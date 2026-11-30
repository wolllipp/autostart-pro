import { Text as NativeText, TextProps, TextStyle, StyleSheet } from 'react-native';

type Props = TextProps & { variant?: 'body' | 'display' };

export function ThemedText({ variant = 'body', style, ...props }: Props) {
  const resolvedStyle = StyleSheet.flatten(style) as TextStyle | undefined;
  const weight = resolvedStyle?.fontWeight;
  const family = variant === 'display' ? 'Unbounded_600SemiBold'
    : weight === '800' || weight === '900' ? 'Manrope_800ExtraBold'
      : weight === '700' ? 'Manrope_700Bold'
        : weight === '600' ? 'Manrope_600SemiBold'
          : weight === '500' ? 'Manrope_500Medium' : 'Manrope_400Regular';
  return <NativeText {...props} style={[{ fontFamily: family }, style]} />;
}
