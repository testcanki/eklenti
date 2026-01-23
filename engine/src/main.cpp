#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

#include "whisper.h"

struct Args {
  std::string input;
  std::string model;
  std::string lang;
  std::string out_srt;
  std::string out_json;
};

struct WavData {
  int sample_rate = 0;
  std::vector<float> samples;
};

static std::string format_timestamp(int64_t t) {
  int64_t total_ms = t * 10;
  int hours = static_cast<int>(total_ms / 3600000);
  total_ms %= 3600000;
  int minutes = static_cast<int>(total_ms / 60000);
  total_ms %= 60000;
  int seconds = static_cast<int>(total_ms / 1000);
  int ms = static_cast<int>(total_ms % 1000);
  std::ostringstream oss;
  oss << std::setfill('0') << std::setw(2) << hours << ":"
      << std::setw(2) << minutes << ":"
      << std::setw(2) << seconds << ","
      << std::setw(3) << ms;
  return oss.str();
}

static bool read_wav_mono_16(const std::string &path, WavData &out) {
  std::ifstream file(path, std::ios::binary);
  if (!file) {
    return false;
  }

  char riff[4];
  file.read(riff, 4);
  if (std::strncmp(riff, "RIFF", 4) != 0) {
    return false;
  }
  file.ignore(4);
  char wave[4];
  file.read(wave, 4);
  if (std::strncmp(wave, "WAVE", 4) != 0) {
    return false;
  }

  uint16_t audio_format = 0;
  uint16_t num_channels = 0;
  uint32_t sample_rate = 0;
  uint16_t bits_per_sample = 0;
  uint32_t data_size = 0;

  while (file && !file.eof()) {
    char chunk_id[4];
    uint32_t chunk_size = 0;
    file.read(chunk_id, 4);
    if (file.eof()) {
      break;
    }
    file.read(reinterpret_cast<char *>(&chunk_size), 4);

    if (std::strncmp(chunk_id, "fmt ", 4) == 0) {
      file.read(reinterpret_cast<char *>(&audio_format), 2);
      file.read(reinterpret_cast<char *>(&num_channels), 2);
      file.read(reinterpret_cast<char *>(&sample_rate), 4);
      file.ignore(6);
      file.read(reinterpret_cast<char *>(&bits_per_sample), 2);
      if (chunk_size > 16) {
        file.ignore(chunk_size - 16);
      }
    } else if (std::strncmp(chunk_id, "data", 4) == 0) {
      data_size = chunk_size;
      break;
    } else {
      file.ignore(chunk_size);
    }
  }

  if (audio_format != 1 || bits_per_sample != 16 || data_size == 0) {
    return false;
  }

  out.sample_rate = static_cast<int>(sample_rate);
  size_t sample_count = data_size / 2;
  std::vector<int16_t> pcm(sample_count);
  file.read(reinterpret_cast<char *>(pcm.data()), data_size);

  out.samples.resize(sample_count);
  if (num_channels == 1) {
    for (size_t i = 0; i < sample_count; ++i) {
      out.samples[i] = pcm[i] / 32768.0f;
    }
  } else {
    size_t frames = sample_count / num_channels;
    out.samples.resize(frames);
    for (size_t i = 0; i < frames; ++i) {
      int32_t sum = 0;
      for (uint16_t ch = 0; ch < num_channels; ++ch) {
        sum += pcm[i * num_channels + ch];
      }
      out.samples[i] = (sum / static_cast<float>(num_channels)) / 32768.0f;
    }
  }

  return true;
}

static bool parse_args(int argc, char **argv, Args &args) {
  for (int i = 1; i < argc; ++i) {
    std::string key = argv[i];
    if (key == "--input" && i + 1 < argc) {
      args.input = argv[++i];
    } else if (key == "--model" && i + 1 < argc) {
      args.model = argv[++i];
    } else if (key == "--lang" && i + 1 < argc) {
      args.lang = argv[++i];
    } else if (key == "--out_srt" && i + 1 < argc) {
      args.out_srt = argv[++i];
    } else if (key == "--out_json" && i + 1 < argc) {
      args.out_json = argv[++i];
    }
  }

  return !args.input.empty() && !args.model.empty() && !args.out_srt.empty() && !args.out_json.empty();
}

int main(int argc, char **argv) {
  Args args;
  if (!parse_args(argc, argv, args)) {
    std::cerr << "Usage: engine --input <wav> --model <path> --lang <auto|tr|en> --out_srt <path> --out_json <path>" << std::endl;
    return 1;
  }

  WavData wav;
  if (!read_wav_mono_16(args.input, wav)) {
    std::cerr << "Failed to read WAV input." << std::endl;
    return 2;
  }

  whisper_context *ctx = whisper_init_from_file(args.model.c_str());
  if (!ctx) {
    std::cerr << "Failed to load model." << std::endl;
    return 3;
  }

  whisper_full_params params = whisper_full_default_params(WHISPER_SAMPLING_BEAM_SEARCH);
  params.print_progress = false;
  params.print_realtime = false;
  params.print_timestamps = false;
  params.translate = false;
  if (!args.lang.empty() && args.lang != "auto") {
    params.language = args.lang.c_str();
  } else {
    params.language = "auto";
  }

  params.progress_callback = [](struct whisper_context *, struct whisper_state *, int progress, void *) {
    std::cout << "Progress: " << progress << "%" << std::endl;
  };

  if (whisper_full(ctx, params, wav.samples.data(), wav.samples.size()) != 0) {
    std::cerr << "Transcription failed." << std::endl;
    whisper_free(ctx);
    return 4;
  }

  int segments = whisper_full_n_segments(ctx);

  std::ofstream srt(args.out_srt, std::ios::binary);
  if (!srt) {
    std::cerr << "Unable to write SRT." << std::endl;
    whisper_free(ctx);
    return 6;
  }

  std::ofstream json(args.out_json, std::ios::binary);
  if (!json) {
    std::cerr << "Unable to write JSON." << std::endl;
    whisper_free(ctx);
    return 7;
  }

  json << "{\n  \"segments\": [\n";

  for (int i = 0; i < segments; ++i) {
    int64_t t0 = whisper_full_get_segment_t0(ctx, i);
    int64_t t1 = whisper_full_get_segment_t1(ctx, i);
    const char *text = whisper_full_get_segment_text(ctx, i);

    srt << i + 1 << "\n";
    srt << format_timestamp(t0) << " --> " << format_timestamp(t1) << "\n";
    srt << text << "\n\n";

    json << "    {\"index\": " << i + 1 << ", \"start\": \"" << format_timestamp(t0)
         << "\", \"end\": \"" << format_timestamp(t1) << "\", \"text\": "
         << std::quoted(std::string(text)) << "}";
    if (i + 1 < segments) {
      json << ",";
    }
    json << "\n";
  }

  json << "  ]\n}\n";

  whisper_free(ctx);
  std::cout << "Done." << std::endl;
  return 0;
}
