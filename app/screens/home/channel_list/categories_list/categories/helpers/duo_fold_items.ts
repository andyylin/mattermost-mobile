// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {DMS_CATEGORY} from '@constants/categories';

import type {FlattenedItem} from './flatten_categories';

export type DuoCategoryFoldSection = 'all' | 'channels' | 'directMessages';

export function filterFlattenedItemsForDuoFold(items: FlattenedItem[], section: DuoCategoryFoldSection): FlattenedItem[] {
    if (section === 'all') {
        return items;
    }

    const dmsIndex = items.findIndex((item) => item.type === 'header' && item.category.type === DMS_CATEGORY);
    if (dmsIndex === -1) {
        return section === 'channels' ? items : [];
    }

    if (section === 'channels') {
        return items.slice(0, dmsIndex);
    }

    return items.slice(dmsIndex);
}
