// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useKeyboardHeight} from '@hooks/device';
import {useDuoFoldBoundaryY, useDuoLayoutState, useDuoPortraitFoldStack} from '@hooks/duo_layout';

type Props = {
    top: ReactNode;
    bottom: ReactNode;

    /** When the keyboard is open, keep the bottom slot above the fold (conversation composer). */
    moveBottomAboveFoldWithKeyboard?: boolean;
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    pane: {
        minHeight: 0,
    },
});

const DuoPortraitFoldSplit = ({top, bottom, moveBottomAboveFoldWithKeyboard}: Props) => {
    const enabled = useDuoPortraitFoldStack();
    const layoutState = useDuoLayoutState();
    const boundaryY = useDuoFoldBoundaryY();
    const keyboardHeight = useKeyboardHeight();

    const topFlex = useMemo(() => {
        if (!enabled || !boundaryY || layoutState.height <= 0) {
            return 1;
        }
        return Math.max(0.2, Math.min(0.8, boundaryY / layoutState.height));
    }, [boundaryY, enabled, layoutState.height]);

    const bottomFlex = useMemo(() => Math.max(0, 1 - topFlex), [topFlex]);

    if (!enabled) {
        return (
            <View style={styles.root}>
                {top}
                {bottom}
            </View>
        );
    }

    if (moveBottomAboveFoldWithKeyboard && keyboardHeight > 0) {
        return (
            <View style={styles.root}>
                <View style={[styles.pane, {flex: 1}]}>
                    {top}
                    {bottom}
                </View>
            </View>
        );
    }

    return (
        <View style={styles.root}>
            <View style={[styles.pane, {flex: topFlex}]}>
                {top}
            </View>
            <View style={[styles.pane, {flex: bottomFlex}]}>
                {bottom}
            </View>
        </View>
    );
};

export default DuoPortraitFoldSplit;
