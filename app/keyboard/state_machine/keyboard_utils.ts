// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Platform} from 'react-native';

import {DEFAULT_INPUT_ACCESSORY_HEIGHT, MINIMAL_EMOJI_LIST_HEIGHT, SEARCH_BAR_HEIGHT, SEARCH_CONTAINER_PADDING, SEARCH_VISIBILITY_OFFSET} from '@keyboard/constants';
import {InputContainerStateType, type ActionUpdates, type StateEvent, type StateSnapshot} from '@keyboard/state_machine/types';

/**
 * Guard function to check if keyboard height indicates a software keyboard
 * Heights > 75px are considered meaningful software keyboard heights
 */
export const isSoftwareKeyboard = (snapshot: StateSnapshot, event: StateEvent): boolean => {
    'worklet';
    const height = event.height ?? snapshot.keyboardEventHeight;
    return height > 75;
};

/**
 * Guard function to check if keyboard height is near zero
 * Heights < 75px are considered zero (keyboard fully dismissed or external keyboard).
 * hasZeroKeyboardHeight extends this to catch hardware keyboard events that arrive with
 * a small but non-zero height — but only when the event height is itself below the
 * software keyboard threshold. A clear software keyboard height (> 75) always wins.
 */
export const isZeroHeight = (snapshot: StateSnapshot, event: StateEvent): boolean => {
    'worklet';
    const height = event.height ?? snapshot.keyboardEventHeight;
    if (height > 75) {
        return false;
    }
    return height < 75 || snapshot.hasZeroKeyboardHeight;
};

/**
 * Calculate adjusted keyboard height accounting for tab bar and safe area
 * Uses progressive calculation based on keyboard progress
 */
export function calculateAdjustedHeight(
    lastKeyboardHeight: number,
    tabBarHeight: number,
    safeAreaBottom: number,
    rawHeight: number,
): number {
    'worklet';

    const targetHeight = lastKeyboardHeight > 0 ? lastKeyboardHeight : rawHeight;
    const keyboardProgress = rawHeight > 0 ? Math.min(1, rawHeight / Math.max(targetHeight, DEFAULT_INPUT_ACCESSORY_HEIGHT)) : 0;
    const tabBarAdjustment = tabBarHeight + (safeAreaBottom * keyboardProgress);
    return Math.max(0, rawHeight - tabBarAdjustment);
}

/**
 * Height of the software keyboard frame from the bottom of the screen, including
 * any prediction / suggestions strip or third-party keyboard accessory bar.
 */
export function resolveKeyboardFrameHeight(snapshot: StateSnapshot, rawKeyboardHeight: number): number {
    'worklet';

    const currentState = snapshot.currentState;
    const tracksFullFrame = currentState === InputContainerStateType.KEYBOARD_OPENING ||
        currentState === InputContainerStateType.KEYBOARD_OPEN;
    if (!tracksFullFrame || rawKeyboardHeight <= 0) {
        return rawKeyboardHeight;
    }

    return Math.max(rawKeyboardHeight, snapshot.lastKeyboardHeight);
}

/** Lift for the composer stack from a full keyboard-frame height (before translateY). */
export function resolvePostInputLiftFromKeyboardFrame(
    frameHeight: number,
    tabBarHeight: number,
    safeAreaBottom: number,
): number {
    'worklet';

    const tabBarAdjustment = tabBarHeight + safeAreaBottom;
    if (frameHeight <= tabBarAdjustment) {
        return 0;
    }
    return frameHeight - tabBarAdjustment;
}

/**
 * Minimum postInputTranslateY so the top of the composer chrome (toolbar + send)
 * clears the top edge of the full keyboard frame.
 */
export function resolveMinPostInputLiftForComposerChrome(params: {
    keyboardFrameHeight: number;
    tabBarHeight: number;
    safeAreaBottom: number;
    composerChromeHeight: number;
}): number {
    'worklet';

    const {keyboardFrameHeight, tabBarHeight, safeAreaBottom, composerChromeHeight} = params;
    const keyboardTopFromScreenBottom = keyboardFrameHeight;
    const composerBottomFromScreenBottom = tabBarHeight + safeAreaBottom;
    const composerTopFromScreenBottom = composerBottomFromScreenBottom + composerChromeHeight;
    return Math.max(0, keyboardTopFromScreenBottom - composerTopFromScreenBottom);
}

/**
 * Calculate keyboard-related updates (postInputTranslateY, scrollOffset)
 * This drives the scroll padding and scroll compensation
 */
export function calculateKeyboardUpdates(snapshot: StateSnapshot, adjustedHeight: number, rawKeyboardHeight: number): ActionUpdates {
    'worklet';

    const currentState = snapshot.currentState;
    const isOpening = currentState === InputContainerStateType.KEYBOARD_OPENING;
    const isOpen = currentState === InputContainerStateType.KEYBOARD_OPEN;
    const usesFullKeyboardFrame = isOpening || isOpen;

    let effectiveHeight: number;
    if (usesFullKeyboardFrame) {
        const frameHeight = resolveKeyboardFrameHeight(snapshot, rawKeyboardHeight);
        const baseLift = resolvePostInputLiftFromKeyboardFrame(
            frameHeight,
            snapshot.tabBarHeight,
            snapshot.safeAreaBottom,
        );
        const chromeLift = snapshot.postInputContainerHeight > 0 ?
            resolveMinPostInputLiftForComposerChrome({
                keyboardFrameHeight: frameHeight,
                tabBarHeight: snapshot.tabBarHeight,
                safeAreaBottom: snapshot.safeAreaBottom,
                composerChromeHeight: snapshot.postInputContainerHeight,
            }) :
            0;
        effectiveHeight = Math.max(baseLift, chromeLift);
    } else {
        effectiveHeight = adjustedHeight;
    }

    const updates: ActionUpdates = {
        postInputTranslateY: {value: effectiveHeight, animated: false},
    };

    if (usesFullKeyboardFrame && rawKeyboardHeight > 0) {
        const peakFrame = resolveKeyboardFrameHeight(snapshot, rawKeyboardHeight);
        if (peakFrame > snapshot.lastKeyboardHeight) {
            updates.lastKeyboardHeight = {value: peakFrame, animated: false};
        }
    }

    if (Platform.OS === 'ios') {
        updates.scrollOffset = {value: effectiveHeight, animated: false};
    }

    return updates;
}

/**
 * Calculate the total height of search UI components (search bar + padding + visibility offset)
 * This is the additional height added on top of keyboard height when emoji search is active
 * @param tabBarHeight - Tab bar height (for tablets in split view)
 * @param safeAreaBottom - Bottom safe area height (for devices with notch or home indicator)
 * @returns The total height of search components
 */
export function getEmojiSearchActiveHeight(tabBarHeight: number, safeAreaBottom: number): number {
    'worklet';

    return (SEARCH_BAR_HEIGHT + SEARCH_CONTAINER_PADDING + SEARCH_VISIBILITY_OFFSET + MINIMAL_EMOJI_LIST_HEIGHT + tabBarHeight) - safeAreaBottom;
}

/**
 * Calculate emoji search height based on keyboard height
 * @param keyboardHeight - Current keyboard height (0 if no keyboard or hardware keyboard)
 * @param tabBarHeight - Tab bar height (for tablets in split view)
 * @param safeAreaBottom - Bottom safe area height
 * @returns The calculated search height
 */
export function calculateSearchHeight(keyboardHeight: number, tabBarHeight: number, safeAreaBottom: number): number {
    'worklet';

    return keyboardHeight + getEmojiSearchActiveHeight(tabBarHeight, safeAreaBottom);
}
