// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import RNUtils, {type WindowDimensions} from '@mattermost/rnutils';
import React, {useContext, useEffect, useRef, useState} from 'react';
import {AppState, Keyboard, Platform} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {DeviceContext} from '@context/device';
import {getRnUtilsEmitter, testSetRnUtilsEmitter} from '@utils/rnutils_emitter';

export function roundWindowDimension(value: number): number {
    return Math.round(value);
}

export function windowDimensionsEqual(
    lhs: WindowDimensions,
    rhs: WindowDimensions,
): boolean {
    return roundWindowDimension(lhs.width) === roundWindowDimension(rhs.width) &&
        roundWindowDimension(lhs.height) === roundWindowDimension(rhs.height);
}

export function testSetUtilsEmitter(emitter: Parameters<typeof testSetRnUtilsEmitter>[0]) {
    testSetRnUtilsEmitter(emitter);
}

export function useSplitView() {
    const {isSplit} = React.useContext(DeviceContext);
    return isSplit;
}

export function useAppState() {
    const [appState, setAppState] = useState(AppState.currentState);

    useEffect(() => {
        const listener = AppState.addEventListener('change', (nextState) => {
            setAppState(nextState);
        });

        return () => listener.remove();
    }, [appState]);

    return appState;
}

export function useWindowDimensions() {
    const [dimensions, setDimensions] = useState(RNUtils.getWindowDimensions());
    const dimensionsRef = useRef(dimensions);
    dimensionsRef.current = dimensions;

    useEffect(() => {
        const onDimensionsChanged = (window: WindowDimensions) => {
            if (windowDimensionsEqual(dimensionsRef.current, window)) {
                return;
            }
            dimensionsRef.current = window;
            setDimensions(window);
        };
        const listener = getRnUtilsEmitter().addListener('DimensionsChanged', onDimensionsChanged);

        return () => listener.remove();
    }, []);

    return dimensions;
}

export function useIsTablet() {
    const {isSplit, isTablet} = useContext(DeviceContext);
    return isTablet && !isSplit;
}

export function useKeyboardHeightWithDuration() {
    const [keyboardHeight, setKeyboardHeight] = useState({height: 0, duration: 0});
    const updateTimeout = useRef<NodeJS.Timeout | null>(null);
    const insets = useSafeAreaInsets();

    useEffect(() => {
        const show = Keyboard.addListener(Platform.select({ios: 'keyboardWillShow', default: 'keyboardDidShow'}), async (event) => {
            setKeyboardHeight({height: event.endCoordinates.height, duration: event.duration});
        });

        const hide = Keyboard.addListener(Platform.select({ios: 'keyboardWillHide', default: 'keyboardDidHide'}), (event) => {

            if (updateTimeout.current != null) {
                clearTimeout(updateTimeout.current);
                updateTimeout.current = null;
            }
            setKeyboardHeight({height: 0, duration: event.duration});
        });

        return () => {
            show.remove();
            hide.remove();
        };
    }, [insets.bottom]);

    return keyboardHeight;
}

export function useKeyboardHeight() {
    const {height} = useKeyboardHeightWithDuration();
    return height;
}

export function useKeyboardOverlap() {
    const keyboardHeight = useKeyboardHeight();
    const insets = useSafeAreaInsets();

    const phoneOverlap = keyboardHeight || insets.bottom;

    return phoneOverlap;
}
