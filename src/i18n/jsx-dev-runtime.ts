/** То же самое для режима разработки. */
import * as dev from 'react/jsx-dev-runtime';
import type { ElementType } from 'react';
import { localize, type Props } from './localize';

type Dev = (type: ElementType, props: Props, ...rest: unknown[]) => unknown;
export const Fragment = dev.Fragment;
export const jsxDEV: Dev = (type, props, ...rest) =>
  (dev as unknown as { jsxDEV: Dev }).jsxDEV(type, localize(props), ...rest);
