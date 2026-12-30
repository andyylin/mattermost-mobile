// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useMemo} from 'react';
import {Platform, Pressable, Text, View} from 'react-native';
import Animated, {useAnimatedStyle, withTiming, type SharedValue} from 'react-native-reanimated';

import CompassIcon from '@components/compass_icon';
import NavigationButton, {type NavigationButtonProps} from '@components/navigation_button';
import TouchableWithFeedback from '@components/touchable_with_feedback';
import ViewConstants from '@constants/view';
import {useDuoHeaderTrailingInset, useDuoNavigationHeaderCornerControlTop} from '@hooks/duo_corner_inset';
import {useNavigationHeaderPaddingTop} from '@hooks/header';
import {changeOpacity, makeStyleSheetFromTheme} from '@utils/theme';
import {typography} from '@utils/typography';

type Props = {
    defaultHeight: number;
    hasSearch: boolean;
    isLargeTitle: boolean;
    heightOffset: number;
    leftComponent?: React.ReactElement;
    onBackPress?: () => void;
    onTitlePress?: () => void;
    rightButtons?: NavigationButtonProps[];
    rightComponent?: React.ReactNode;
    scrollValue?: SharedValue<number>;
    showBackButton?: boolean;
    subtitle?: string;
    subtitleCompanion?: React.ReactElement;

    // Replaces the subtitle row when provided. See NavigationHeader's Props.
    subtitleComponent?: React.ReactElement;
    theme: Theme;
    title?: string;
    titleCompanion?: React.ReactElement;
    titleTestID?: string;
}

const hitSlop = {top: 20, bottom: 20, left: 20, right: 20};

const getStyleSheet = makeStyleSheetFromTheme((theme: Theme) => ({
    centered: {
        alignItems: Platform.select({android: 'flex-start', ios: 'center'}),
    },
    container: {
        alignItems: 'center',
        backgroundColor: theme.sidebarBg,
        flexDirection: 'row',
        justifyContent: 'flex-start',
        overflow: 'visible',
        paddingHorizontal: 16,
        zIndex: 10,
    },
    pressed: {
        opacity: 0.72,
    },
    subtitleContainer: {
        flexDirection: 'row',
        justifyContent: Platform.select({android: 'flex-start', ios: 'center'}),
        left: Platform.select({ios: undefined, default: 3}),
    },
    subtitle: {
        color: changeOpacity(theme.sidebarHeaderTextColor, 0.72),
        ...typography('Body', 75),
        lineHeight: 12,
        marginBottom: 8,
        marginTop: 2,
        height: 13,
    },
    titleContainer: {
        alignItems: Platform.select({android: 'flex-start', ios: 'center'}),
        justifyContent: 'center',
        flex: 3,
        height: '100%',
        ...Platform.select({
            ios: {
                flex: undefined,
                width: '100%',
                position: 'absolute',
                left: 16,
                bottom: 0,
                zIndex: 1,
            },
        }),
    },
    leftAction: {
        alignItems: 'center',
        flexDirection: 'row',
    },
    leftContainer: {
        height: '100%',
        justifyContent: 'center',
        ...Platform.select({
            ios: {
                paddingLeft: 4,
                zIndex: 5,
                position: 'absolute',
                bottom: 0,
            },
        }),
    },
    rightContainer: {
        alignItems: 'center',
        flexDirection: 'row',
        height: '100%',
        justifyContent: 'flex-end',
        ...Platform.select({
            ios: {
                right: 4,
                bottom: 0,
                position: 'absolute',
                zIndex: 2,
            },
        }),
    },
    rightButtonContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    title: {
        color: theme.sidebarHeaderTextColor,
        ...typography('Heading', 300),
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
}));

const Header = ({
    defaultHeight,
    hasSearch,
    isLargeTitle,
    heightOffset,
    leftComponent,
    onBackPress,
    onTitlePress,
    rightButtons,
    rightComponent,
    scrollValue,
    showBackButton = true,
    subtitle,
    subtitleCompanion,
    subtitleComponent,
    theme,
    title,
    titleCompanion,
    titleTestID = 'navigation.header.title',
}: Props) => {
    const styles = getStyleSheet(theme);
    const headerPaddingTop = useNavigationHeaderPaddingTop();
    const leadingCornerControlTop = useDuoNavigationHeaderCornerControlTop('leading');
    const trailingCornerControlTop = useDuoNavigationHeaderCornerControlTop('trailing');
    const trailingInset = useDuoHeaderTrailingInset();

    const opacity = useAnimatedStyle(() => {
        if (!isLargeTitle) {
            return {opacity: 1};
        }

        if (hasSearch) {
            return {opacity: 0};
        }

        const barHeight = heightOffset - ViewConstants.LARGE_HEADER_TITLE_HEIGHT;
        const val = (scrollValue?.value || 0);
        const showDuration = 200;
        const hideDuration = 50;
        const duration = val >= barHeight ? showDuration : hideDuration;
        const opacityValue = val >= barHeight ? 1 : 0;
        return {
            opacity: withTiming(opacityValue, {duration}),
        };
    }, [heightOffset, isLargeTitle, hasSearch]);

    const containerAnimatedStyle = useAnimatedStyle(() => ({
        height: defaultHeight,
        paddingTop: headerPaddingTop,
    }), [defaultHeight, headerPaddingTop]);

    const containerStyle = useMemo(() => (
        [styles.container, containerAnimatedStyle]), [styles, containerAnimatedStyle]);

    const additionalTitleStyle = useMemo(() => {
        return {
            marginLeft: Platform.select({android: showBackButton && !leftComponent ? 20 : 0}),
            paddingHorizontal: Platform.select({
                ios: rightButtons?.length === 2 || rightComponent ? 90 : 60,
                android: 8,
            }),
        };
    }, [leftComponent, showBackButton, rightButtons, rightComponent]);

    const leftContainerStyle = useMemo(() => {
        if (leadingCornerControlTop <= 0) {
            return styles.leftContainer;
        }
        return [
            styles.leftContainer,
            Platform.OS === 'ios' ? {
                bottom: undefined,
                top: leadingCornerControlTop,
                backgroundColor: theme.sidebarBg,
                paddingBottom: 4,
                paddingLeft: 12,
                paddingRight: 8,
                zIndex: 20,
            } : {
                backgroundColor: theme.sidebarBg,
                marginTop: leadingCornerControlTop,
                paddingBottom: 4,
                paddingHorizontal: 8,
                zIndex: 20,
            },
        ];
    }, [leadingCornerControlTop, styles.leftContainer, theme.sidebarBg]);

    const rightContainerStyle = useMemo(() => {
        const trailingStyle = trailingInset > 0 ? {marginRight: trailingInset} : undefined;
        if (trailingCornerControlTop <= 0) {
            return trailingStyle ? [styles.rightContainer, trailingStyle] : styles.rightContainer;
        }
        return [
            styles.rightContainer,
            Platform.OS === 'ios' ? {
                bottom: undefined,
                top: trailingCornerControlTop,
                backgroundColor: theme.sidebarBg,
                paddingBottom: 4,
                paddingLeft: 8,
                paddingRight: 12,
                zIndex: 20,
            } : {
                backgroundColor: theme.sidebarBg,
                marginTop: trailingCornerControlTop,
                paddingBottom: 4,
                paddingHorizontal: 8,
                zIndex: 20,
            },
            trailingStyle,
        ];
    }, [trailingCornerControlTop, trailingInset, styles.rightContainer, theme.sidebarBg]);

    return (
        <Animated.View style={containerStyle}>
            {showBackButton &&
            <Animated.View style={leftContainerStyle}>
                <TouchableWithFeedback
                    borderlessRipple={true}
                    onPress={onBackPress}
                    rippleRadius={20}
                    type={Platform.select({android: 'native', default: 'opacity'})}
                    testID='navigation.header.back'
                    hitSlop={hitSlop}
                >
                    <Animated.View style={styles.leftAction}>
                        <CompassIcon
                            size={24}
                            name={Platform.select({android: 'arrow-left', ios: 'arrow-back-ios'})!}
                            color={theme.sidebarHeaderTextColor}
                        />
                        {leftComponent}
                    </Animated.View>
                </TouchableWithFeedback>
            </Animated.View>
            }
            <Animated.View style={[styles.titleContainer, additionalTitleStyle]}>
                <TouchableWithFeedback
                    disabled={!onTitlePress}
                    onPress={onTitlePress}
                    type='opacity'
                >
                    <View style={styles.centered}>
                        {!hasSearch &&
                        <View style={styles.titleRow}>
                            <Animated.Text
                                ellipsizeMode='tail'
                                numberOfLines={1}
                                style={[styles.title, opacity]}
                                testID={titleTestID}
                            >
                                {title}
                            </Animated.Text>
                            {titleCompanion}
                        </View>
                        }
                        {!isLargeTitle && !subtitleComponent && Boolean(subtitle || subtitleCompanion) &&
                        <View style={styles.subtitleContainer}>
                            <Text
                                ellipsizeMode='tail'
                                numberOfLines={1}
                                style={styles.subtitle}
                                testID='navigation.header.subtitle'
                            >
                                {subtitle}
                            </Text>
                            {subtitleCompanion}
                        </View>
                        }
                    </View>
                </TouchableWithFeedback>
                {/* Outside the title button so screen readers can reach the buttons inside it, but still opens the same screen when tapped. */}
                {!isLargeTitle && Boolean(subtitleComponent) &&
                <Pressable
                    accessible={false}
                    disabled={!onTitlePress}
                    onPress={onTitlePress}
                    style={({pressed}) => [styles.subtitleContainer, pressed && styles.pressed]}
                    testID='navigation.header.subtitle_component'
                >
                    {subtitleComponent}
                </Pressable>
                }
            </Animated.View>
            <Animated.View style={rightContainerStyle}>
                {rightComponent}
                {Boolean(rightButtons?.length) &&
                rightButtons?.map((r) => (
                    <NavigationButton
                        id={r.id}
                        key={r.id}
                        accessibilityLabel={r.accessibilityLabel}
                        borderless={r.borderless}
                        disabled={r.disabled}
                        iconName={r.iconName}
                        isLoading={r.isLoading}
                        count={r.count}
                        onPress={r.onPress}
                        rippleRadius={r.rippleRadius}
                        testID={r.testID}
                    />
                ))
                }
            </Animated.View>
        </Animated.View>
    );
};

export default React.memo(Header);

