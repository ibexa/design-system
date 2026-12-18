export const getViewportInsetTop = (element: HTMLElement): number => {
    const insetTop = parseFloat(window.getComputedStyle(element).getPropertyValue('--ids-dropdown-viewport-inset-top'));

    return Number.isNaN(insetTop) ? 0 : insetTop;
};
