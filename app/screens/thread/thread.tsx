// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useIsFocused} from '@react-navigation/native';
import {useNavigation} from 'expo-router';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {defineMessages, useIntl} from 'react-intl';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';
import {type Edge, SafeAreaView} from 'react-native-safe-area-context';

import {storeLastViewedThreadIdAndServer, removeLastViewedThreadIdAndServer} from '@actions/app/global';
import FloatingCallContainer from '@calls/components/floating_call_container';
import NavigationHeader from '@components/navigation_header';
import RoundedHeaderContext from '@components/rounded_header_context';
import {Screens} from '@constants';
import useAndroidHardwareBackHandler from '@hooks/android_back_handler';
import useDidUpdate from '@hooks/did_update';
import {useDuoMessageColumnHorizontalInsets} from '@hooks/duo_corner_inset';
import {useDuoLayoutState, useMasterDetailLayout} from '@hooks/duo_layout';
import {usesDuoMessageColumnHorizontalInsets} from '@utils/duo_layout';
import {useDefaultHeaderHeight} from '@hooks/header';
import {navigateBack} from '@screens/navigation';
import EphemeralStore from '@store/ephemeral_store';
import {NavigationStore} from '@store/navigation_store';

import ThreadContent from './thread_content';
import ThreadFollowButton from './thread_follow_button';

import type PostModel from '@typings/database/models/servers/post';

type ThreadProps = {
    isCRTEnabled: boolean;
    includeChannelBanner: boolean;
    showJoinCallBanner: boolean;
    isInACall: boolean;
    showIncomingCalls: boolean;
    rootId: string;
    rootPost?: PostModel;
    scheduledPostCount: number;
    isTabletView?: boolean;
    channelName?: string;
};

const threadMessages = defineMessages({
    thread: {
        id: 'thread.header.thread',
        defaultMessage: 'Thread',
    },
    threadIn: {
        id: 'thread.header.thread_in',
        defaultMessage: 'in {channelName}',
    },
});

const styles = StyleSheet.create({
    flex: {flex: 1},
    splitRoot: {overflow: 'visible'},
});

const defaultSafeAreaViewEdges: Edge[] = ['left', 'right', 'bottom'];

const Thread = ({
    isCRTEnabled,
    includeChannelBanner,
    rootId,
    rootPost,
    showJoinCallBanner,
    isInACall,
    showIncomingCalls,
    scheduledPostCount,
    isTabletView,
    channelName,
}: ThreadProps) => {
    const [containerHeight, setContainerHeight] = useState(0);
    const navigation = useNavigation();
    const isVisible = useIsFocused();
    const intl = useIntl();
    const masterDetail = useMasterDetailLayout();
    const duoLayout = useDuoLayoutState();
    const messageColumnInsets = useDuoMessageColumnHorizontalInsets();
    const defaultHeight = useDefaultHeaderHeight();
    const embeddedInSplit = Boolean(masterDetail && isTabletView);

    const safeAreaViewEdges: Edge[] = useMemo(() => {
        if (embeddedInSplit) {
            if (usesDuoMessageColumnHorizontalInsets(duoLayout)) {
                return [];
            }
            return ['left', 'right'];
        }
        return defaultSafeAreaViewEdges;
    }, [duoLayout, embeddedInSplit]);

    const messageColumnInsetStyle = useMemo(() => {
        if (!embeddedInSplit) {
            return null;
        }
        const {leading, trailing} = messageColumnInsets;
        if (leading <= 0 && trailing <= 0) {
            return null;
        }
        return {paddingLeft: leading, paddingRight: trailing};
    }, [embeddedInSplit, messageColumnInsets]);

    const onBackPress = useCallback(() => {
        navigateBack();
    }, []);

    useAndroidHardwareBackHandler(Screens.THREAD, embeddedInSplit ? onBackPress : navigation.goBack);

    const splitFollowButton = rootId ? <ThreadFollowButton threadId={rootId}/> : null;

    const splitHeaderTitle = intl.formatMessage(threadMessages.thread);
    const splitHeaderSubtitle = channelName ? intl.formatMessage(threadMessages.threadIn, {channelName}) : undefined;

    const contextStyle = useMemo(() => ({
        top: defaultHeight,
    }), [defaultHeight]);

    const contentStyle = useMemo(() => ({
        flex: 1,
        marginTop: embeddedInSplit ? defaultHeight : 0,
    }), [defaultHeight, embeddedInSplit]);

    useEffect(() => {
        if (embeddedInSplit) {
            return;
        }
        if (isCRTEnabled && rootId) {
            navigation.setOptions({
                headerRight: () => (
                    <ThreadFollowButton threadId={rootId}/>
                ),
            });
        } else {
            navigation.setOptions({
                headerRight: undefined,
            });
        }
    }, [rootId, isCRTEnabled, navigation, embeddedInSplit]);

    useEffect(() => {
        // when opened from notification, first screen in stack is HOME
        // if last screen was global thread or thread opened from notification, store the last viewed thread id
        const isFromGlobalOrNotification = NavigationStore.getScreensInStack()[1] === Screens.GLOBAL_THREADS || NavigationStore.getScreensInStack()[1] === Screens.HOME;
        if (isCRTEnabled && isFromGlobalOrNotification) {
            storeLastViewedThreadIdAndServer(rootId);
        }

        return () => {
            if (isCRTEnabled) {
                removeLastViewedThreadIdAndServer();
            }
            if (rootId === EphemeralStore.getCurrentThreadId()) {
                EphemeralStore.setCurrentThreadId('');
            }
            if (!embeddedInSplit) {
                navigation.setOptions({
                    headerRight: undefined,
                });
            }
        };
    }, [isCRTEnabled, embeddedInSplit, navigation, rootId]);

    useDidUpdate(() => {
        if (!rootPost) {
            navigation.goBack();
        }
    }, [rootPost]);

    const onLayout = useCallback((e: LayoutChangeEvent) => {
        setContainerHeight(e.nativeEvent.layout.height);
    }, []);

    const showFloatingCallContainer = showJoinCallBanner || isInACall || showIncomingCalls;

    return (
        <SafeAreaView
            style={[styles.flex, embeddedInSplit && styles.splitRoot, messageColumnInsetStyle]}
            edges={safeAreaViewEdges}
            testID='thread.screen'
            onLayout={onLayout}
        >
            {embeddedInSplit &&
            <NavigationHeader
                isLargeTitle={false}
                onBackPress={onBackPress}
                rightComponent={isCRTEnabled ? splitFollowButton : null}
                showBackButton={false}
                subtitle={splitHeaderSubtitle}
                title={splitHeaderTitle}
            />
            }
            {embeddedInSplit &&
            <View style={contextStyle}>
                <RoundedHeaderContext/>
            </View>
            }
            {!embeddedInSplit && <RoundedHeaderContext/>}
            {Boolean(rootPost) && (
                <View style={contentStyle}>
                    <ThreadContent
                        rootId={rootId}
                        rootPost={rootPost!}
                        scheduledPostCount={scheduledPostCount}
                        containerHeight={containerHeight}
                        enabled={isVisible}
                        includeChannelBanner={includeChannelBanner}
                    />
                </View>
            )}
            {showFloatingCallContainer &&
            <FloatingCallContainer
                channelId={rootPost?.channelId}
                showJoinCallBanner={showJoinCallBanner}
                showIncomingCalls={showIncomingCalls}
                isInACall={isInACall}
                threadScreen={true}
            />
            }
        </SafeAreaView>
    );
};

export default Thread;
