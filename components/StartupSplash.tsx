import { Image, StyleSheet, View } from 'react-native';

export default function StartupSplash() {
  return (
    <View style={styles.container}>
      <Image
        source={require('../assets/images/splash.png')}
        style={styles.image}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8FDF8',
  },

  image: {
    width: '100%',
    height: '100%',
  },
});