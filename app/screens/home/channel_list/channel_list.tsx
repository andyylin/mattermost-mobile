// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useManagedConfig} from '@mattermost/react-native-emm';
import {useIsFocused, useNavigation, useRoute} from '@react-navigation/native';
import React, {useCallback, useEffect} from 'react';
import {useIntl} from 'react-intl';
import {BackHandler, DeviceEventEmitter, StyleSheet, ToastAndroid, View} from 'react-native';
import Animated, {FadeIn, useAnimatedStyle, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {storeLastViewedTeamIdAndServer} from '@actions/app/global';
import {refetchCurrentUser} from '@actions/remote/user';
import FloatingCallContainer from '@calls/components/floating_call_container';
import AnnouncementBanner from '@components/announcement_banner';
import ConnectionBanner from '@components/connection_banner';
import TeamSidebar from '@components/team_sidebar';
import {Navigation as NavigationConstants, Screens} from '@constants';
import {HOME_TAB_SCREENS} from '@constants/screens';
import {useServerUrl} from '@context/server';
import {useTheme} from '@context/theme';
import useDidUpdate from '@hooks/did_update';
import {useDuoLayoutState, useMasterDetailLayout} from '@hooks/duo_layout';
import PerformanceMetricsManager from '@managers/performance_metrics_manager';
import {dismissAllRoutesAndPopToScreen, navigateToScreen} from '@screens/navigation';
import EphemeralStore from '@store/ephemeral_store';
import {NavigationStore, useCurrentScreen} from '@store/navigation_store';
import {resolveHomeSplitTopSpacerHeight} from '@utils/duo_layout';
import {isMainActivity} from '@utils/helpers';
import {tryRunAppReview} from '@utils/reviews';
import {addSentryContext} from '@utils/sentry';

import AdditionalTabletView from './additional_tablet_view';
import CategoriesList from './categories_list';
import Servers from './servers';

import type {LaunchType} from '@typings/launch';

type ChannelProps = {
    hasChannels: boolean;
    isCRTEnabled: boolean;
    hasTeams: boolean;
    hasMoreThanOneTeam: boolean;
    isLicensed: boolean;
    showToS: boolean;
    launchType: LaunchType;
    coldStart?: boolean;
    currentUserId?: string;
    currentTeamId: string;
    hasCurrentUser: boolean;
    showIncomingCalls: boolean;
};

const styles = StyleSheet.create({
    content: {
        flex: 1,
        flexDirection: 'row',
    },
    flex: {
        flex: 1,
    },
});

let backPressedCount = 0;
let backPressTimeout: NodeJS.Timeout|undefined;

// This is needed since the Database Provider is recreating this component
// when the database is changed (couldn't find exactly why), re-triggering
// the effect. This makes sure the rate logic is only handle on the first
// run. Most of the normal users won't see this issue, but on edge times
// (near the time you will see the rate dialog) will show when switching
// servers.
let hasRendered = false;

const ChannelListScreen = (props: ChannelProps) => {
    const theme = useTheme();
    const managedConfig = useManagedConfig<ManagedConfig>();
    const intl = useIntl();

    const duoLayout = useDuoLayoutState();
    const masterDetail = useMasterDetailLayout();
    const route = useRoute();
    const isFocused = useIsFocused();
    const navigation = useNavigation();
    const currentScreen = useCurrentScreen();
    const insets = useSafeAreaInsets();
    const serverUrl = useServerUrl();
    const params = route.params as {direction: string};
    const canAddOtherServers = managedConfig?.allowOtherServers !== 'false';
    const isTabScreen = currentScreen && HOME_TAB_SCREENS.has(currentScreen);

    const handleBackPress = useCallback(() => {
        const focused = navigation.isFocused();

        if (isMainActivity()) {
            if (!backPressedCount && focused) {
                backPressedCount++;
                ToastAndroid.show(intl.formatMessage({
                    id: 'mobile.android.back_handler_exit',
                    defaultMessage: 'Press back again to exit',
                }), ToastAndroid.SHORT);

                if (backPressTimeout) {
                    clearTimeout(backPressTimeout);
                }
                backPressTimeout = setTimeout(() => {
                    clearTimeout(backPressTimeout!);
                    backPressedCount = 0;
                }, 2000);
                return true;
            }
            BackHandler.exitApp();
            return true;
        }
        return false;
    }, [intl, navigation]);

    const animated = useAnimatedStyle(() => {
        if (!isTabScreen) {
            return {};
        }

        if (!isFocused) {
            let initial = 0;
            if (params?.direction) {
                initial = -25;
            }
            return {
                opacity: withTiming(0, {duration: 150}),
                transform: [{translateX: withTiming(initial, {duration: 150})}],
            };
        }
        return {
            opacity: withTiming(1, {duration: 150}),
            transform: [{translateX: withTiming(0, {duration: 150})}],
        };
    }, [isFocused, isTabScreen, params]);

    const topSpacerHeight = resolveHomeSplitTopSpacerHeight(insets.top, duoLayout);

    const top = useAnimatedStyle(() => {
        return {height: topSpacerHeight, backgroundColor: theme.sidebarBg};
    }, [theme, topSpacerHeight]);

    useEffect(() => {
        if (props.currentTeamId) {
            storeLastViewedTeamIdAndServer(props.currentTeamId);
        }
    }, [props.currentTeamId]);

    useDidUpdate(() => {
        if (!props.hasTeams) {
            navigateToScreen(Screens.SELECT_TEAM, undefined, true);
        }
    }, [props.hasTeams]);

    useEffect(() => {
        const back = BackHandler.addEventListener('hardwareBackPress', handleBackPress);
        return () => back.remove();
    }, [handleBackPress]);

    useEffect(() => {
        addSentryContext(serverUrl);
    }, [serverUrl]);

    useEffect(() => {
        if (props.showToS && !NavigationStore.isToSOpen()) {
            navigateToScreen(Screens.TERMS_OF_SERVICE);
        }
    }, [props.showToS]);

    useEffect(() => {
        if (!props.hasCurrentUser || !props.currentUserId) {
            refetchCurrentUser(serverUrl, props.currentUserId);
        }

    // - serverUrl is stable from useServerUrl hook
    // - We only need to re-run when the current user state changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.currentUserId, props.hasCurrentUser]);

    useEffect(() => {
        if (hasRendered) {
            return;
        }
        hasRendered = true;
        if (!NavigationStore.isToSOpen()) {
            tryRunAppReview(props.launchType, props.coldStart);
        }
    }, [props.launchType, props.coldStart]);

    useEffect(() => {
        PerformanceMetricsManager.finishLoad('HOME', serverUrl);
        PerformanceMetricsManager.measureTimeToInteraction();

        // Only needed on mount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!masterDetail) {
            return undefined;
        }

        const visible = NavigationStore.getVisibleScreen();
        if (visible !== Screens.CHANNEL && visible !== Screens.THREAD && visible !== Screens.GLOBAL_THREADS && visible !== Screens.GLOBAL_DRAFTS) {
            return undefined;
        }

        // Split view already shows the list beside the channel; popping again remounts the list.
        if (visible === Screens.CHANNEL && NavigationStore.isScreenInStack(Screens.CHANNEL_LIST)) {
            return undefined;
        }

        // Capture the open thread before the phone stack is dismissed. The detail
        // pane needs that root id, or the thread renders blank and Follow disappears.
        const threadId = visible === Screens.THREAD ? EphemeralStore.getCurrentThreadId() : '';

        let cancelled = false;
        (async () => {
            await dismissAllRoutesAndPopToScreen(Screens.CHANNEL_LIST);
            if (cancelled) {
                return;
            }
            if (visible === Screens.THREAD && threadId) {
                DeviceEventEmitter.emit(NavigationConstants.NAVIGATION_HOME, visible, {rootId: threadId});
                return;
            }
            DeviceEventEmitter.emit(NavigationConstants.NAVIGATION_HOME, visible);
        })();

        return () => {
            cancelled = true;
        };
    }, [masterDetail]);

    return (
        <Animated.View
            entering={FadeIn.duration(350)}
            style={styles.flex}
            testID='channel_list.screen'
        >
            <Animated.View style={top}/>
            <ConnectionBanner/>
            {props.isLicensed &&
            <AnnouncementBanner/>
            }
            <View style={styles.content}>
                {canAddOtherServers && <Servers/>}
                <Animated.View
                    style={[styles.content, animated]}
                >
                    <TeamSidebar
                        iconPad={canAddOtherServers}
                        hasMoreThanOneTeam={props.hasMoreThanOneTeam}
                    />
                    <CategoriesList
                        iconPad={canAddOtherServers && !props.hasMoreThanOneTeam}
                        isCRTEnabled={props.isCRTEnabled}
                        moreThanOneTeam={props.hasMoreThanOneTeam}
                        hasChannels={props.hasChannels}
                    />
                    {masterDetail && props.hasChannels &&
                    <AdditionalTabletView/>
                    }
                    {props.showIncomingCalls && !masterDetail &&
                    <FloatingCallContainer
                        showIncomingCalls={props.showIncomingCalls}
                        channelsScreen={true}
                    />
                    }
                </Animated.View>
            </View>
        </Animated.View>
    );
};

export default ChannelListScreen;
