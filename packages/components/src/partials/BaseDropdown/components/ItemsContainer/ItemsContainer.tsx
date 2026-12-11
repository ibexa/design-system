import React, { useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePopper } from 'react-popper';

import { filterDropdownEntries, flattenDropdownItems } from '../../utils/items';
import { ItemsList } from '../ItemsList';
import { Search } from '../Search';
import { TranslatorContext } from '@ids-context/Translator';
import { getViewportInsetTop } from '../../utils/viewportInset';
import { useKeyDown } from '@ids-hooks/useKeyEvent';

import {
    ItemsContainerItemsStylesType,
    ItemsContainerMoveActiveFocusDirection,
    ItemsContainerProps,
    ItemsContainerStylesType,
} from './ItemsContainer.types';
import { BaseDropdownItem } from '../../BaseDropdown.types';

const VIEWPORT_MARGIN = 16;

export const ItemsContainer = <T extends BaseDropdownItem>({
    closeDropdown,
    containerAttributes = {},
    filterFunction,
    getItemAttributes,
    getNextFocusableItem,
    hasSearch,
    isItemSelected,
    isOpen,
    items,
    maxVisibleItems,
    minWidth = 0,
    onDropdownItemClick,
    referenceElement,
    renderFooter,
    renderItem,
}: ItemsContainerProps<T>) => {
    const Translator = useContext(TranslatorContext);
    const groupIdPrefix = useId();
    const searchRef = useRef<HTMLInputElement>(null);
    const itemsRef = useRef<HTMLUListElement>(null);
    const [isTopPlacementForced, setIsTopPlacementForced] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [popperElement, setPopperElement] = useState<HTMLDivElement | null>(null);
    const [itemsContainerWidth, setItemsContainerWidth] = useState(0);
    const [itemsContainerAvailableWidth, setItemsContainerAvailableWidth] = useState(0);
    const [itemsMaxHeight, setItemsMaxHeight] = useState(0);
    const viewportInsetTop = referenceElement ? getViewportInsetTop(referenceElement) : 0;
    const { styles, attributes } = usePopper(referenceElement, popperElement, {
        modifiers: [{ name: 'flip', options: { padding: { top: viewportInsetTop } } }],
        placement: isTopPlacementForced ? 'top-start' : 'bottom-start',
        strategy: 'fixed',
    });
    const flatItems = useMemo(() => flattenDropdownItems(items), [items]);
    const hasSearchInput = hasSearch ?? flatItems.length > maxVisibleItems;
    const filteredEntries = useMemo(() => filterDropdownEntries(items, searchTerm, filterFunction), [items, searchTerm, filterFunction]);
    const filteredItems = useMemo(() => flattenDropdownItems(filteredEntries), [filteredEntries]);
    const hasNoResults = !!searchTerm && filteredItems.length === 0;
    const firstFocusableItemId = hasSearchInput ? undefined : filteredItems[0]?.id;
    const onItemClick = (item: T) => {
        onDropdownItemClick(item, {
            closeDropdown,
        });
    };
    const itemsContainerStyles: ItemsContainerStylesType = {
        ...styles.popper,
        '--ids-dropdown-available-width': itemsContainerAvailableWidth ? `${itemsContainerAvailableWidth}px` : undefined,
        minWidth: itemsContainerWidth || minWidth ? `${Math.max(itemsContainerWidth, minWidth)}px` : 'auto',
    };
    const getItemsStyles = () => {
        const itemsStyles: ItemsContainerItemsStylesType = {
            '--max-visible-items': maxVisibleItems,
        };

        if (itemsMaxHeight) {
            itemsStyles.maxHeight = `${itemsMaxHeight}px`;
        }

        return itemsStyles;
    };
    const popperPlacement = attributes.popper?.['data-popper-placement'] === 'top-start' ? 'top' : 'bottom';
    const getNaturalItemsHeight = useCallback(() => {
        if (!itemsRef.current) {
            return 0;
        }

        const { style: itemsStyle } = itemsRef.current;
        const { maxHeight: inlineMaxHeight } = itemsStyle;

        itemsStyle.removeProperty('max-height');

        const naturalItemsHeight = itemsRef.current.offsetHeight;

        itemsStyle.maxHeight = inlineMaxHeight;

        return naturalItemsHeight;
    }, []);
    const calculateMaxAvailableItemsHeight = useCallback(
        (availableHeight: number) => {
            if (!isOpen || !popperElement || !itemsRef.current) {
                return 0;
            }

            const { marginTop: itemsMarginTop, marginBottom: itemsMarginBottom } = window.getComputedStyle(popperElement);
            const { top: itemsContainerTop, bottom: itemsContainerBottom } = popperElement.getBoundingClientRect();
            const { top: itemsTop, bottom: itemsBottom } = itemsRef.current.getBoundingClientRect();
            const topHeight = parseInt(itemsMarginTop, 10) + (itemsTop - itemsContainerTop);
            const bottomHeight = parseInt(itemsMarginBottom, 10) + (itemsContainerBottom - itemsBottom);
            const calculatedAvailableHeight = availableHeight - topHeight - bottomHeight;

            return calculatedAvailableHeight;
        },
        [popperElement, isOpen],
    );
    const moveActiveFocus = (event: KeyboardEvent, direction: ItemsContainerMoveActiveFocusDirection) => {
        if (isOpen) {
            event.preventDefault();
            const { activeElement } = window.document;

            if (activeElement instanceof HTMLElement && itemsRef.current instanceof HTMLUListElement) {
                const nextElement = getNextFocusableItem(activeElement, direction, {
                    itemsList: itemsRef.current,
                    search: searchRef.current,
                });

                if (nextElement) {
                    nextElement.focus();
                }
            }
        }
    };

    useEffect(() => {
        const clickOutsideHandler = (event: MouseEvent) => {
            if (event.target instanceof Node && !popperElement?.contains(event.target) && !referenceElement?.contains(event.target)) {
                closeDropdown();
            }
        };

        if (isOpen) {
            setSearchTerm('');
            searchRef.current?.focus();

            window.document.body.addEventListener('click', clickOutsideHandler);

            return () => {
                window.document.body.removeEventListener('click', clickOutsideHandler);
            };
        }
    }, [isOpen, popperElement, referenceElement]);

    useLayoutEffect(() => {
        if (isOpen && referenceElement) {
            const { left: referenceLeft } = referenceElement.getBoundingClientRect();
            const availableWidth = document.documentElement.clientWidth - referenceLeft - VIEWPORT_MARGIN;

            setItemsContainerWidth(referenceElement.offsetWidth);
            setItemsContainerAvailableWidth(availableWidth);
        } else {
            setItemsMaxHeight(0);
        }
    }, [isOpen, referenceElement]);

    useLayoutEffect(() => {
        if (styles.popper.transform && referenceElement) {
            const getAvailableHeight = () => {
                if (popperPlacement === 'bottom') {
                    const { innerHeight: windowHeight } = window;
                    const { bottom: dropdownBottom } = referenceElement.getBoundingClientRect();

                    return windowHeight - dropdownBottom;
                }

                return referenceElement.getBoundingClientRect().top - viewportInsetTop;
            };
            const availableHeight = getAvailableHeight();
            const availableItemsHeight = calculateMaxAvailableItemsHeight(availableHeight);
            const naturalItemsHeight = getNaturalItemsHeight();
            const originalDropdownFitsInViewport = availableItemsHeight > naturalItemsHeight;

            if (originalDropdownFitsInViewport) {
                setItemsMaxHeight(0);
            } else {
                setItemsMaxHeight(availableItemsHeight);
            }
        }
    }, [
        styles.popper.transform,
        popperPlacement,
        referenceElement,
        calculateMaxAvailableItemsHeight,
        filteredItems,
        getNaturalItemsHeight,
        viewportInsetTop,
    ]);

    useLayoutEffect(() => {
        if (isOpen && referenceElement) {
            const { top: referenceTop, bottom: referenceBottom } = referenceElement.getBoundingClientRect();
            const { innerHeight: windowHeight } = window;

            if (referenceBottom < 0 || referenceTop > windowHeight) {
                closeDropdown();

                return;
            }

            const availableSpaceAbove = referenceTop - viewportInsetTop;
            const availableSpaceBelow = windowHeight - referenceBottom;
            const naturalItemsHeight = getNaturalItemsHeight();
            const originalDropdownFitsInViewport = availableSpaceBelow > naturalItemsHeight;
            const moreSpaceAbove = availableSpaceAbove > availableSpaceBelow;
            const showDropdownAbove = moreSpaceAbove && !originalDropdownFitsInViewport;

            setIsTopPlacementForced(showDropdownAbove);
        }
    }, [isOpen, referenceElement, styles.popper.transform, filteredItems, getNaturalItemsHeight, viewportInsetTop]);

    useKeyDown(
        ['Enter', ' '],
        (event) => {
            const { activeElement } = window.document;

            if (isOpen && activeElement?.classList.contains('ids-dropdown__item') && activeElement instanceof HTMLElement) {
                event.preventDefault();
                activeElement.click();
            }
        },
        popperElement,
    );

    useKeyDown(
        ['Escape'],
        () => {
            if (isOpen) {
                closeDropdown();
                referenceElement?.focus();
            }
        },
        popperElement,
    );

    useKeyDown(
        ['ArrowDown', 'Tab'],
        (event) => {
            moveActiveFocus(event, ItemsContainerMoveActiveFocusDirection.Down);
        },
        popperElement,
    );

    useKeyDown(
        ['ArrowUp'],
        (event) => {
            moveActiveFocus(event, ItemsContainerMoveActiveFocusDirection.Up);
        },
        popperElement,
    );

    if (!isOpen) {
        return null;
    }

    return (
        <div
            className="ids-dropdown__items-container"
            ref={setPopperElement}
            style={itemsContainerStyles}
            {...containerAttributes}
            {...attributes.popper}
        >
            <Search isVisible={hasSearchInput} searchRef={searchRef} searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
            <ul className="ids-dropdown__items" ref={itemsRef} style={getItemsStyles()}>
                <ItemsList
                    entries={filteredEntries}
                    firstFocusableItemId={firstFocusableItemId}
                    getItemAttributes={getItemAttributes}
                    groupIdPrefix={groupIdPrefix}
                    isItemSelected={isItemSelected}
                    onItemClick={onItemClick}
                    renderItem={renderItem}
                />
            </ul>
            {hasNoResults && (
                <div aria-live="polite" className="ids-dropdown__no-results">
                    {Translator.trans(/*@Desc("No results found")*/ 'ids.dropdown.search.no_results')}
                </div>
            )}
            {renderFooter?.()}
        </div>
    );
};
