#include <whisper.h>

#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

struct WavData {
  int sample_rate = 0;
  std::vector<float> samples;
};

bool read_wav_file(const std::string & path, WavData & out) {
  std::ifstream file(path, std::ios::binary);
  if (!file) {
    return false;
  }

  char riff[4];
  file.read(riff, 4);
  if (std::string(riff, 4) != "RIFF") {
    return false;
  }

  file.ignore(4);
  char wave[4];
  file.read(wave, 4);
  if (std::string(wave, 4) != "WAVE") {
    return false;
  }

  uint16_t audio_format = 0;
  uint16_t num_channels = 0;
  uint32_t sample_rate = 0;
  uint16_t bits_per_sample = 0;
  uint32_t data_size = 0;

  while (file) {
    char chunk_id[4];
    uint32_t chunk_size = 0;
    file.read(chunk_id, 4);
    file.read(reinterpret_cast<char *>(&chunk_size), 4);
    if (!file) {
      break;
    }

    std::string id(chunk_id, 4);
    if (id == "fmt ") {
      file.read(reinterpret_cast<char *>(&audio_format), sizeof(audio_format));
      file.read(reinterpret_cast<char *>(&num_channels), sizeof(num_channels));
      file.read(reinterpret_cast<char *>(&sample_rate), sizeof(sample_rate));
      file.ignore(6);
      file.read(reinterpret_cast<char *>(&bits_per_sample), sizeof(bits_per_sample));
      if (chunk_size > 16) {
        file.ignore(chunk_size - 16);
      }
    } else if (id == "data") {
      data_size = chunk_size;
      break;
    } else {
      file.ignore(chunk_size);
    }
  }

  if (audio_format != 1 || bits_per_sample != 16 || num_channels < 1 || sample_rate == 0 || data_size == 0) {
    return false;
  }

  std::vector<int16_t> pcm(data_size / sizeof(int16_t));
  file.read(reinterpret_cast<char *>(pcm.data()), data_size);
  if (!file) {
    return false;
  }

  out.sample_rate = static_cast<int>(sample_rate);
  out.samples.resize(pcm.size());

  for (size_t i = 0; i < pcm.size(); ++i) {
    out.samples[i] = pcm[i] / 32768.0f;
  }

  if (num_channels > 1) {
    std::vector<float> mono;
    mono.reserve(out.samples.size() / num_channels);
    for (size_t i = 0; i + (num_channels - 1) < out.samples.size(); i += num_channels) {
      float sum = 0.0f;
      for (uint16_t c = 0; c < num_channels; ++c) {
        sum += out.samples[i + c];
      }
      mono.push_back(sum / num_channels);
    }
    out.samples.swap(mono);
  }

  return true;
}

std::string format_timestamp(int64_t t_ms) {
  int64_t ms = t_ms % 1000;
  int64_t s = (t_ms / 1000) % 60;
  int64_t m = (t_ms / 60000) % 60;
  int64_t h = t_ms / 3600000;

  char buffer[32];
  std::snprintf(buffer, sizeof(buffer), "%02lld:%02lld:%02lld,%03lld",
                static_cast<long long>(h), static_cast<long long>(m),
                static_cast<long long>(s), static_cast<long long>(ms));
  return std::string(buffer);
}

int main(int argc, char ** argv) {
  std::string input_path;
  std::string model_path;
  std::string lang;
  std::string out_srt;
  std::string out_json;

  for (int i = 1; i < argc; ++i) {
    std::string arg = argv[i];
    if (arg == "--input" && i + 1 < argc) {
      input_path = argv[++i];
    } else if (arg == "--model" && i + 1 < argc) {
      model_path = argv[++i];
    } else if (arg == "--lang" && i + 1 < argc) {
      lang = argv[++i];
    } else if (arg == "--out_srt" && i + 1 < argc) {
      out_srt = argv[++i];
    } else if (arg == "--out_json" && i + 1 < argc) {
      out_json = argv[++i];
    }
  }

  if (input_path.empty() || model_path.empty() || out_srt.empty() || out_json.empty()) {
    std::cerr << "Missing required arguments." << std::endl;
    return 2;
  }

  WavData wav;
  if (!read_wav_file(input_path, wav)) {
    std::cerr << "Failed to read WAV file." << std::endl;
    return 3;
  }

  whisper_context * ctx = whisper_init_from_file(model_path.c_str());
  if (!ctx) {
    std::cerr << "Failed to load model." << std::endl;
    return 4;
  }

  whisper_full_params params = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
  params.print_realtime = false;
  params.print_progress = true;
  params.print_timestamps = true;
  params.print_special = false;
  params.translate = false;
  params.language = lang == "auto" ? nullptr : lang.c_str();

  if (whisper_full(ctx, params, wav.samples.data(), wav.samples.size()) != 0) {
    std::cerr << "Transcription failed." << std::endl;
    whisper_free(ctx);
    return 5;
  }

  int segment_count = whisper_full_n_segments(ctx);

  std::ofstream srt(out_srt, std::ios::out | std::ios::binary);
  if (!srt) {
    std::cerr << "Failed to open SRT output." << std::endl;
    whisper_free(ctx);
    return 6;
  }

  std::ofstream json(out_json, std::ios::out | std::ios::binary);
  if (!json) {
    std::cerr << "Failed to open JSON output." << std::endl;
    whisper_free(ctx);
    return 7;
  }

  json << "{\n  \"segments\": [\n";

  for (int i = 0; i < segment_count; ++i) {
    int64_t t0 = whisper_full_get_segment_t0(ctx, i);
    int64_t t1 = whisper_full_get_segment_t1(ctx, i);
    const char * text = whisper_full_get_segment_text(ctx, i);

    int64_t start_ms = t0 * 10;
    int64_t end_ms = t1 * 10;

    srt << (i + 1) << "\n";
    srt << format_timestamp(start_ms) << " --> " << format_timestamp(end_ms) << "\n";
    srt << text << "\n\n";

    json << "    {\n";
    json << "      \"index\": " << i << ",\n";
    json << "      \"start_ms\": " << start_ms << ",\n";
    json << "      \"end_ms\": " << end_ms << ",\n";
    json << "      \"text\": " << "\"";
    for (const char * p = text; *p; ++p) {
      if (*p == '"' || *p == '\\') {
        json << '\\' << *p;
      } else if (*p == '\n') {
        json << "\\n";
      } else {
        json << *p;
      }
    }
    json << "\"\n";
    json << "    }";
    if (i + 1 < segment_count) {
      json << ",";
    }
    json << "\n";
  }

  json << "  ]\n}\n";

  whisper_free(ctx);
  std::cout << "Done." << std::endl;
  return 0;
}
