// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {GlassView, isLiquidGlassAvailable} from 'expo-glass-effect';
import React, {useEffect, useMemo, useState} from 'react';
import {DeviceEventEmitter, Platform, Pressable, StyleSheet, View} from 'react-native';
import Animated, {useAnimatedStyle, withTiming} from 'react-native-reanimated';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';

import {Events, Navigation as NavigationConstants, Screens, View as ViewConstants} from '@constants';
import {useWindowDimensions} from '@hooks/device';
import {changeOpacity, makeStyleSheetFromTheme} from '@utils/theme';

import Account from './account';
import Home from './home';
import Mentions from './mentions';
import SavedMessages from './saved_messages';
import Search from './search';
import {navigateToTabByName, pressTabAtIndex} from './tab_navigation';
import {useDuoSideTabBar} from './use_duo_side_tab_bar';

import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';

const glassAvailable = Platform.OS === 'ios' && isLiquidGlassAvailable();

const getStyleSheet = makeStyleSheetFromTheme((theme: Theme) => ({
    container: {
        alignContent: 'center',
        flexDirection: 'row',
        height: ViewConstants.BOTTOM_TAB_HEIGHT,
        justifyContent: 'center',
        backgroundColor: glassAvailable ? 'transparent' : theme.centerChannelBg,
    },
    outerContainer: {
        backgroundColor: glassAvailable ? 'transparent' : theme.centerChannelBg,
        boxShadow: glassAvailable ? undefined : '0px -4px 4px rgba(61, 60, 64, 0.08)',
    },
    glassLayer: {
        ...StyleSheet.absoluteFillObject,
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        overflow: 'hidden',
    },
    item: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
    },
    separator: {
        borderTopColor: changeOpacity(theme.centerChannelColor, 0.08),
        borderTopWidth: 0.5,
    },
    slider: {
        backgroundColor: theme.buttonBg,
        borderBottomLeftRadius: 4,
        borderBottomRightRadius: 4,
        width: 48,
        height: 4,
    },
    sliderContainer: {
        height: 4,
        position: 'absolute',
        top: 0,
        left: 10,
        alignItems: 'center',
    },
}));

const TabComponents: Record<string, React.ComponentType<{isFocused: boolean; theme: Theme}>> = {
    [Screens.ACCOUNT]: Account,
    [Screens.CHANNEL_LIST]: Home,
    [Screens.MENTIONS]: Mentions,
    [Screens.SAVED_MESSAGES]: SavedMessages,
    [Screens.SEARCH]: Search,
};

function TabBar({state, descriptors, navigation, theme}: BottomTabBarProps & {theme: Theme}) {
    const [visible, setVisible] = useState<boolean|undefined>();
    const {width} = useWindowDimensions();
    const tabs = useMemo(() => state.routes.filter((route) => route.name !== 'index'), [state.routes]);
    const selectedTabIndex = useMemo(() => {
        const active = state.routes[state.index];
        const index = tabs.findIndex((route) => route.key === active?.key);
        return index >= 0 ? index : 0;
    }, [state.index, state.routes, tabs]);
    const tabWidth = width / tabs.length;
    const style = getStyleSheet(theme);
    const safeareaInsets = useSafeAreaInsets();
    const usesNativeSideBar = useDuoSideTabBar({state, navigation, theme, tabs});

    useEffect(() => {
        const event = DeviceEventEmitter.addListener(Events.TAB_BAR_VISIBLE, (show) => {
            setVisible(show);
        });

        return () => event.remove();
    }, []);

    useEffect(() => {
        const listner = DeviceEventEmitter.addListener(NavigationConstants.NAVIGATION_HOME, () => {
            navigation.navigate(Screens.HOME);
        });

        return () => listner.remove();
    });

    useEffect(() => {
        const listner = DeviceEventEmitter.addListener(NavigationConstants.NAVIGATE_TO_TAB, ({screen, params = {}}: {screen: string; params: Record<string, unknown>}) => {
            navigateToTabByName(navigation, state, screen, params);
        });

        return () => listner.remove();
    }, [navigation, state]);

    const transform = useAnimatedStyle(() => {
        const translateX = withTiming(selectedTabIndex * tabWidth, {duration: 150});
        return {
            transform: [{translateX}],
        };
    }, [selectedTabIndex, tabWidth]);

    const animatedStyle = useAnimatedStyle(() => {
        if (visible === undefined) {
            return {transform: [{translateY: 0}]};
        }

        const height = visible ? withTiming(0, {duration: 200}) : withTiming(52 + safeareaInsets.bottom, {duration: 150});
        return {
            transform: [{translateY: height}],
        };
    }, [visible, safeareaInsets.bottom]);

    if (usesNativeSideBar) {
        return null;
    }

    return (
        <SafeAreaView edges={['bottom']}>
            <Animated.View style={style.outerContainer}>
                {glassAvailable && (
                    <GlassView
                        style={style.glassLayer}
                        glassEffectStyle='regular'
                    />
                )}
                <Animated.View style={[style.container, !glassAvailable && style.separator, animatedStyle]}>
                    <Animated.View
                        style={[
                            style.sliderContainer,
                            {width: tabWidth - 20},
                            transform,
                        ]}
                    >
                        <View style={style.slider}/>
                    </Animated.View>
                    {tabs.map((route, index) => {
                        const {options} = descriptors[route.key];
                        const isFocused = selectedTabIndex === index;

                        const onPress = () => {
                            pressTabAtIndex(navigation, tabs, state.history, selectedTabIndex, index, route);
                        };

                        const onLongPress = () => {
                            navigation.emit({
                                type: 'tabLongPress',
                                target: route.key,
                            });
                        };

                        const Component = TabComponents[route.name];
                        const tabContent = Component ? (
                            <Component
                                isFocused={isFocused}
                                theme={theme}
                            />
                        ) : null;

                        return (
                            <Pressable
                                key={route.name}
                                accessibilityRole='button'
                                accessibilityState={isFocused ? {selected: true} : {}}
                                accessibilityLabel={options.tabBarAccessibilityLabel}
                                testID={options.tabBarButtonTestID}
                                onPress={onPress}
                                onLongPress={onLongPress}
                                style={({pressed}) => [style.item, pressed && {opacity: 0.72}]}
                            >
                                {tabContent}
                            </Pressable>
                        );
                    })}
                </Animated.View>
            </Animated.View>
        </SafeAreaView>
    );
}

export default TabBar;
