/** Обычная разметка React, только русские тексты по дороге на экран переводятся на язык игрока. */
import { Fragment, jsx as one, jsxs as many } from 'react/jsx-runtime';
import type { ElementType, Key } from 'react';
import { localize, type Props } from './localize';

export { Fragment };
export const jsx = (type: ElementType, props: Props, key?: Key) => one(type, localize(props), key);
export const jsxs = (type: ElementType, props: Props, key?: Key) => many(type, localize(props), key);
