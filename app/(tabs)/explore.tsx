
import React from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';

import { useAppTheme } from '../../contexts/ThemeContext';

const WEBSITE =
  'https://vikinggroupdigital.github.io/walknmore/';

const SUPPORT_EMAIL =
  'Vikinggroup.wnm@gmail.com';

const links = [
  {
    title: 'Official Website',
    subtitle: 'Discover Walk N More',
    icon: 'globe-outline',
    url: WEBSITE,
  },
  {
    title: 'Privacy Policy',
    subtitle: 'How your information is handled',
    icon: 'shield-checkmark-outline',
    url: `${WEBSITE}privacy.html`,
  },
  {
    title: 'Terms of Service',
    subtitle: 'Application terms and conditions',
    icon: 'document-text-outline',
    url: `${WEBSITE}terms.html`,
  },
  {
    title: 'Contact & Support',
    subtitle: SUPPORT_EMAIL,
    icon: 'mail-outline',
    url: `mailto:${SUPPORT_EMAIL}?subject=Walk%20N%20More%20Support`,
  },
] as const;

export default function AboutScreen() {
  const { colors } = useAppTheme();

  const version =
    Constants.expoConfig?.version ?? '1.0.0';

  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Unable to open link',
        url.startsWith('mailto:')
          ? `Please contact us at ${SUPPORT_EMAIL}`
          : `Please open this address in your browser:\n\n${url}`
      );
    }
  };

  return (
    <LinearGradient
      colors={colors.backgroundGradient}
      style={styles.container}
    >
      <SafeAreaView
        style={styles.container}
        edges={['top', 'left', 'right']}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text
            style={[
              styles.pageTitle,
              { color: colors.text },
            ]}
          >
            About
          </Text>

          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Image
              source={require('../../assets/images/icon.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Walk N More logo"
            />

            <Text
              style={[
                styles.appName,
                { color: colors.text },
              ]}
            >
              Walk N More
            </Text>

            <Text
              style={[
                styles.slogan,
                { color: colors.secondary },
              ]}
            >
              WALK · RESET · BE BETTER
            </Text>

            <Text
              style={[
                styles.version,
                { color: colors.muted },
              ]}
            >
              Version {version}
            </Text>

            <View
              style={[
                styles.heroDivider,
                { backgroundColor: colors.border },
              ]}
            />

            <Text
              style={[
                styles.description,
                { color: colors.muted },
              ]}
            >
              Your everyday activity companion.
              Track your steps, reach your goals
              and build healthier everyday habits.
            </Text>
          </View>

          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text },
            ]}
          >
            Information & Support
          </Text>

          <View
            style={[
              styles.linksCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            {links.map((item, index) => (
              <React.Fragment key={item.title}>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={item.title}
                  onPress={() => openLink(item.url)}
                  style={({ pressed }) => [
                    styles.linkRow,
                    {
                      backgroundColor: pressed
                        ? colors.cardAlt
                        : colors.card,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: colors.cardAlt },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={23}
                      color={colors.secondary}
                    />
                  </View>

                  <View style={styles.linkText}>
                    <Text
                      style={[
                        styles.linkTitle,
                        { color: colors.text },
                      ]}
                    >
                      {item.title}
                    </Text>

                    <Text
                      style={[
                        styles.linkSubtitle,
                        { color: colors.muted },
                      ]}
                    >
                      {item.subtitle}
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={19}
                    color={colors.muted}
                  />
                </Pressable>

                {index < links.length - 1 && (
                  <View
                    style={[
                      styles.divider,
                      { backgroundColor: colors.border },
                    ]}
                  />
                )}
              </React.Fragment>
            ))}
          </View>

          <View
            style={[
              styles.disclaimerCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons
              name="information-circle-outline"
              size={24}
              color={colors.secondary}
            />

            <Text
              style={[
                styles.disclaimer,
                { color: colors.muted },
              ]}
            >
              Walk N More is intended for general fitness
              and wellness. Activity, distance and calorie
              values are estimates. This app is not a
              medical device.
            </Text>
          </View>

          <View style={styles.footer}>
            <Text
              style={[
                styles.poweredBy,
                { color: colors.text },
              ]}
            >
              Powered by VikingGroup
            </Text>

            <Text
              style={[
                styles.copyright,
                { color: colors.muted },
              ]}
            >
              © 2026 VikingGroup. All Rights Reserved.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 30,
  },

  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 18,
  },

  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 26,
    alignItems: 'center',
    marginBottom: 24,
  },

  logo: {
    width: 100,
    height: 100,
    borderRadius: 24,
    marginBottom: 18,
  },

  appName: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
    textAlign: 'center',
  },

  slogan: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textAlign: 'center',
    marginTop: 8,
  },

  version: {
    fontSize: 13,
    marginTop: 10,
  },

  heroDivider: {
    height: 1,
    width: '100%',
    marginVertical: 20,
  },

  description: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
    marginLeft: 4,
  },

  linksCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 18,
  },

  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 16,
    gap: 13,
  },

  iconBox: {
    width: 43,
    height: 43,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },

  linkText: {
    flex: 1,
  },

  linkTitle: {
    fontSize: 15,
    fontWeight: '700',
  },

  linkSubtitle: {
    fontSize: 12,
    marginTop: 4,
  },

  divider: {
    height: 1,
    marginHorizontal: 16,
  },

  disclaimerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },

  disclaimer: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
  },

  footer: {
    alignItems: 'center',
    paddingVertical: 26,
  },

  poweredBy: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },

  copyright: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
  },
});
