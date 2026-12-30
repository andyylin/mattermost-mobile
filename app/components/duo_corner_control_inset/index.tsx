// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useMemo} from 'react';
import {View, type StyleProp, type ViewStyle} from 'react-native';

import {useDuoCornerControlInsetTop} from '@hooks/duo_corner_inset';

import type {DuoHorizontalSide} from '@utils/duo_layout';

type Props = {
    children: React.ReactNode;
    contentTop?: number;
    side: DuoHorizontalSide;
    style?: StyleProp<ViewStyle>;
};

const DuoCornerControlInset = ({children, contentTop = 0, side, style}: Props) => {
    const insetTop = useDuoCornerControlInsetTop(side, contentTop);

    const insetStyle = useMemo(() => {
        if (insetTop <= 0) {
            return null;
        }
        return {marginTop: insetTop};
    }, [insetTop]);

    if (!insetStyle) {
        return <>{children}</>;
    }

    return (
        <View
            style={[insetStyle, style]}
            testID={`duo.corner_inset.${side}`}
        >
            {children}
        </View>
    );
};

export default DuoCornerControlInset;
