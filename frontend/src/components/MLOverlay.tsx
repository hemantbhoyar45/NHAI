import React from 'react';
import { StyleSheet, View, Dimensions } from 'react-native';
import Svg, { Rect, Ellipse } from 'react-native-svg';
import Animated, { useAnimatedProps, SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { BoundingBox } from '../types/auth-pipeline';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedView = Animated.createAnimatedComponent(View);

interface MLOverlayProps {
  faceBox: SharedValue<BoundingBox>;
  isAligned: SharedValue<boolean>;
  spoofProbability: SharedValue<number>;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function MLOverlay({ faceBox, isAligned, spoofProbability }: MLOverlayProps) {
  
  // Reanimated style for the dynamic bounding box
  const animatedBoxStyle = useAnimatedStyle(() => {
    // Determine color based on alignment and spoof
    let borderColor = '#6366f1'; // Indigo (Scanning)
    
    if (isAligned.value) {
      if (spoofProbability.value > 0.5) { // Assuming > 0.5 is spoof
        borderColor = '#ef4444'; // Red (Spoof)
      } else {
        borderColor = '#10b981'; // Green (Verified/Aligned)
      }
    }

    // In a real scenario, you must map the frame coordinates to the screen coordinates.
    // For simplicity, assuming direct mapping here.
    return {
      position: 'absolute',
      left: faceBox.value.x,
      top: faceBox.value.y,
      width: faceBox.value.width,
      height: faceBox.value.height,
      borderWidth: 3,
      borderColor: borderColor,
      borderRadius: 8,
      opacity: faceBox.value.width > 0 ? 1 : 0
    };
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg height="100%" width="100%">
        {/* Alignment Guide - Static Dashed Oval */}
        <Ellipse 
          cx={SCREEN_WIDTH / 2} 
          cy={SCREEN_HEIGHT / 2.5} 
          rx={SCREEN_WIDTH * 0.35} 
          ry={SCREEN_HEIGHT * 0.25} 
          stroke="#94a3b8" 
          strokeWidth="3" 
          strokeDasharray="10, 10"
          fill="none" 
        />
      </Svg>
      
      {/* Dynamic Bounding Box using Reanimated for 60fps without React re-renders */}
      <AnimatedView style={animatedBoxStyle} />
    </View>
  );
}
