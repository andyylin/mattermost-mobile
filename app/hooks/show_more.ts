// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useAnimatedStyle, withTiming} from 'react-native-reanimated';

export const useShowMoreAnimatedStyle = (height: number|undefined, maxHeight: number, open: boolean) => {
    return useAnimatedStyle(() => {
        if (height === undefined) {
            return {
                maxHeight,
            };
        }

        if (!open) {
            const value = withTiming(maxHeight, {duration: 300});
            return {
                maxHeight: value,
            };
        }

        // Avoid restarting the expand animation when window height jitters while open.
        return {
            maxHeight: height ?? maxHeight,
        };
    }, [height, maxHeight, open]);
};
