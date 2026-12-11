import React from 'react';

import { PartialStoryFn } from 'storybook/internal/types';

const DEFAULT_INSET_TOP = 64;
export const VIEWPORT_INSET_CONTENT_PADDING = 20;

export const ViewportInsetDecorator = (
    Story: PartialStoryFn,
    { parameters }: { parameters: { insetTop?: number; contentHeight?: number; contentStyle?: React.CSSProperties } },
) => {
    const { contentHeight } = parameters;
    const insetTop = contentHeight ? Math.max(window.innerHeight - contentHeight, 0) : (parameters.insetTop ?? DEFAULT_INSET_TOP);
    const layoutStyle: React.CSSProperties & { '--ids-dropdown-viewport-inset-top': string } = {
        '--ids-dropdown-viewport-inset-top': `${insetTop}px`,
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
    };

    return (
        <div style={layoutStyle}>
            <div data-header={true} style={{ flex: `0 0 ${insetTop}px` }} />
            <div
                style={{
                    display: 'flex',
                    flex: 1,
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    padding: VIEWPORT_INSET_CONTENT_PADDING,
                    ...parameters.contentStyle,
                }}
            >
                <Story />
            </div>
        </div>
    );
};
