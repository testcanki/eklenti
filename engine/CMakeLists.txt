cmake_minimum_required(VERSION 3.16)
project(offline_subtitles_engine LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

option(WHISPER_BUILD_EXAMPLES "" OFF)
option(WHISPER_BUILD_TESTS "" OFF)

add_subdirectory(whisper.cpp)

add_executable(engine src/main.cpp)

target_include_directories(engine PRIVATE whisper.cpp)

target_link_libraries(engine PRIVATE whisper)

if (APPLE)
  set_target_properties(engine PROPERTIES
    BUILD_WITH_INSTALL_RPATH ON
    INSTALL_RPATH "@executable_path"
  )
endif()
