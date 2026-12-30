// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useCallback, useEffect, useState} from 'react';
import {type LayoutChangeEvent} from 'react-native';

const expandedByPostId = new Map<string, boolean>();
const contentHeightByPostId = new Map<string, number>();

export function resolveMeasuredMessageHeight(
    measuredHeight: number,
    maxHeight: number,
    open: boolean,
    previousHeight: number | undefined,
): number | undefined {
    if (open) {
        if (previousHeight !== undefined && measuredHeight <= previousHeight) {
            return previousHeight;
        }
        if (measuredHeight > maxHeight || previousHeight !== undefined) {
            return Math.max(previousHeight ?? 0, measuredHeight);
        }
        return previousHeight;
    }

    if (measuredHeight > maxHeight) {
        return Math.max(previousHeight ?? 0, measuredHeight);
    }

    return previousHeight;
}

export function clearPostMessageShowMoreStateForTests(): void {
    expandedByPostId.clear();
    contentHeightByPostId.clear();
}

export function isPostMessageExpandedForTests(postId: string): boolean {
    return expandedByPostId.get(postId) ?? false;
}

type PostMessageShowMoreState = {
    height: number | undefined;
    onLayout: (event: LayoutChangeEvent) => void;
    open: boolean;
    toggleOpen: () => void;
};

export function usePostMessageShowMore(postId: string, maxHeight: number): PostMessageShowMoreState {
    const [open, setOpenState] = useState(() => expandedByPostId.get(postId) ?? false);
    const [height, setHeightState] = useState<number | undefined>(() => contentHeightByPostId.get(postId));

    useEffect(() => {
        setOpenState(expandedByPostId.get(postId) ?? false);
        setHeightState(contentHeightByPostId.get(postId));
    }, [postId]);

    const setOpen = useCallback((next: boolean) => {
        expandedByPostId.set(postId, next);
        setOpenState(next);
    }, [postId]);

    const toggleOpen = useCallback(() => {
        setOpen(!(expandedByPostId.get(postId) ?? false));
    }, [postId, setOpen]);

    const onLayout = useCallback((event: LayoutChangeEvent) => {
        const measuredHeight = event.nativeEvent.layout.height;
        setHeightState((previousHeight) => {
            const nextHeight = resolveMeasuredMessageHeight(measuredHeight, maxHeight, open, previousHeight);
            if (nextHeight !== undefined && nextHeight !== previousHeight) {
                contentHeightByPostId.set(postId, nextHeight);
            }
            return nextHeight;
        });
    }, [maxHeight, open, postId]);

    return {
        height,
        onLayout,
        open,
        toggleOpen,
    };
}
