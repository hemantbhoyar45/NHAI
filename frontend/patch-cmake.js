/**
 * patch-cmake.js
 * Run after npm install to add c++_shared to all native CMakeLists.
 * Usage: node patch-cmake.js
 *
 * Required because NDK 27 on Windows does not implicitly link libc++_shared.so.
 */
const fs = require('fs');
const path = require('path');

const patches = [
  // expo-modules-core
  {
    file: 'node_modules/expo-modules-core/android/CMakeLists.txt',
    find: 'target_link_libraries(\n  ${PACKAGE_NAME}\n  CommonSettings\n  ${LOG_LIB}\n  fbjni::fbjni\n  ReactAndroid::jsi\n  android\n  ${JSEXECUTOR_LIB}\n  ${NEW_ARCHITECTURE_DEPENDENCIES}\n)',
    replace: 'find_library(CPP_SHARED_LIB c++_shared)\n\ntarget_link_libraries(\n  ${PACKAGE_NAME}\n  CommonSettings\n  ${LOG_LIB}\n  fbjni::fbjni\n  ReactAndroid::jsi\n  android\n  ${JSEXECUTOR_LIB}\n  ${NEW_ARCHITECTURE_DEPENDENCIES}\n  ${CPP_SHARED_LIB}\n)',
  },
  // react-native (ReactNative-application.cmake)
  {
    file: 'node_modules/react-native/ReactAndroid/cmake-utils/ReactNative-application.cmake',
    find: 'target_link_libraries(${CMAKE_PROJECT_NAME}\n        fbjni                               # via 3rd party prefab\n        jsi                                 # prefab ready\n        reactnative                         # prefab ready\n)',
    replace: 'target_link_libraries(${CMAKE_PROJECT_NAME}\n        fbjni                               # via 3rd party prefab\n        jsi                                 # prefab ready\n        reactnative                         # prefab ready\n        c++_shared                          # explicit C++ STL for NDK 27\n)',
  },
  // react-native-reanimated worklets
  {
    file: 'node_modules/react-native-reanimated/android/src/main/cpp/worklets/CMakeLists.txt',
    find: 'target_link_libraries(worklets log ReactAndroid::jsi fbjni::fbjni)',
    replace: 'target_link_libraries(worklets log ReactAndroid::jsi fbjni::fbjni c++_shared)',
  },
  // react-native-reanimated reanimated
  {
    file: 'node_modules/react-native-reanimated/android/src/main/cpp/reanimated/CMakeLists.txt',
    find: 'target_link_libraries(reanimated worklets android)',
    replace: 'target_link_libraries(reanimated worklets android c++_shared)',
  },
  // react-native-svg
  {
    file: 'node_modules/react-native-svg/android/src/main/jni/CMakeLists.txt',
    find: '    ReactAndroid::jsi\n  )',
    replace: '    ReactAndroid::jsi\n    c++_shared\n  )',
  },
  // libyuv (vision-camera-resize-plugin)
  {
    file: 'node_modules/vision-camera-resize-plugin/libyuv/CMakeLists.txt',
    find: 'TARGET_LINK_LIBRARIES\t( yuvconvert ${ly_lib_static} )',
    replace: 'TARGET_LINK_LIBRARIES\t( yuvconvert ${ly_lib_static} c++_shared )',
  },
];

let patched = 0;
let skipped = 0;

for (const patch of patches) {
  const filePath = path.join(__dirname, patch.file);
  if (!fs.existsSync(filePath)) {
    console.log(`⚠  SKIP (not found): ${patch.file}`);
    skipped++;
    continue;
  }
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes(patch.replace)) {
    console.log(`✓  Already patched: ${patch.file}`);
    skipped++;
    continue;
  }
  if (!content.includes(patch.find)) {
    console.log(`⚠  SKIP (pattern not found): ${patch.file}`);
    skipped++;
    continue;
  }
  content = content.replace(patch.find, patch.replace);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`✅ Patched: ${patch.file}`);
  patched++;
}

console.log(`\nDone. ${patched} patched, ${skipped} skipped.`);
