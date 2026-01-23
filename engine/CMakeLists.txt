cmake_minimum_required(VERSION 3.16)
project(offline_captions_engine LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(WHISPER_BUILD_TESTS OFF CACHE BOOL "" FORCE)
set(WHISPER_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
set(WHISPER_BUILD_SERVER OFF CACHE BOOL "" FORCE)

add_subdirectory(third_party/whisper.cpp)

add_executable(engine src/main.cpp)

target_include_directories(engine PRIVATE third_party/whisper.cpp)
target_link_libraries(engine PRIVATE whisper)

if (APPLE)
  target_compile_definitions(engine PRIVATE WHISPER_USE_COREML=0)
endif()
