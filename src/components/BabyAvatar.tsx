import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View, Image, StyleSheet } from 'react-native';
import { colors } from '../config/theme';
import { useProfile } from '../context/ProfileContext';

// The baby's avatar, shown everywhere in the app: the profile photo when
// one was uploaded (settings screen), otherwise an icon placeholder.
export default function BabyAvatar({ size = 48 }: { size?: number }) {
  const { profile } = useProfile();
  const round = { width: size, height: size, borderRadius: size / 2 };

  if (profile.photoUrl) {
    return <Image source={{ uri: profile.photoUrl }} style={[round, styles.photo]} />;
  }
  return (
    <View style={[round, styles.placeholder]}>
      <MaterialCommunityIcons
        name="baby-face-outline"
        size={size * 0.55}
        color={colors.pinkAccent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { backgroundColor: colors.pink },
  placeholder: {
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
