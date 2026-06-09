import { useEffect } from 'react'
import { View, ViewProps } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'

interface SkeletonProps extends ViewProps {
  width?: number | string
  height?: number | string
  rounded?: 'sm' | 'md' | 'lg' | 'full'
  className?: string
}

export function Skeleton({ width, height, rounded = 'md', className, ...props }: SkeletonProps) {
  const opacity = useSharedValue(0.5)

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1000 }),
        withTiming(0.5, { duration: 1000 })
      ),
      -1,
      true
    )
  }, [])

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }))

  let roundedClass = 'rounded-md'
  if (rounded === 'sm') roundedClass = 'rounded-sm'
  if (rounded === 'lg') roundedClass = 'rounded-lg'
  if (rounded === 'full') roundedClass = 'rounded-full'

  return (
    <Animated.View
      style={[
        { width: width as any, height: height as any },
        animatedStyle,
      ]}
      className={`bg-border/60 ${roundedClass} ${className || ''}`}
      {...props}
    />
  )
}
