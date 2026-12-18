import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { VIEWPORT_INSET_CONTENT_PADDING, ViewportInsetDecorator } from '@ids-sb-decorators/ViewportInsetDecorator';
import { DropdownSingleInputStateful } from '.';
import { DropdownSize } from '@ids-partials/BaseDropdown';
import { generateItemsArray } from '@ids-sb-utils/generators';

const SEARCH_ITEMS_PER_GROUP = 5;
const SEARCH_GROUPS_COUNT = 3;
const SINGLE_MATCHING_GROUP_COUNT = 1;
const SMALL_WIDGET_HEIGHT = 32;
const TALL_INSET_TOP = 400;
const ITEMS_CONTAINER_GAP = 4;
const SEARCH_TERM = '1';
const FILTERING_CONTENT_HEIGHT = 560;
const SPACE_ABOVE_SURPLUS = 8;
const BOUNDARY_ITEMS_COUNT = 40;
const CAPPED_ITEMS_COUNT = 20;
const DEFAULT_MAX_VISIBLE_ITEMS = 10;

const getElement = (root: HTMLElement, selector: string) => {
    const element = root.querySelector(selector);

    if (!element) {
        throw new Error(`Element not found: ${selector}`);
    }

    return element;
};
const openDropdown = async (canvasElement: HTMLElement, placement: 'top-start' | 'bottom-start') => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByText('Select an item'));

    const itemsContainer = getElement(canvasElement, '.ids-dropdown__items-container');

    await waitFor(() => expect(itemsContainer).toHaveAttribute('data-popper-placement', placement));

    return itemsContainer;
};
const expectBelowHeader = async (canvasElement: HTMLElement, itemsContainer: Element) => {
    const header = getElement(canvasElement, '[data-header]');

    await expect(itemsContainer.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        header.getBoundingClientRect().bottom + ITEMS_CONTAINER_GAP,
    );
};

const meta: Meta<typeof DropdownSingleInputStateful> = {
    component: DropdownSingleInputStateful,
    tags: ['!dev'],
    args: {
        items: [
            { id: 'value1', label: 'Item 1' },
            { id: 'value2', label: 'Item 2' },
            { id: 'value3', label: 'Item 3' },
        ],
        name: 'default-input',
        onChange: fn(),
    },
};

export default meta;

type Story = StoryObj<typeof DropdownSingleInputStateful>;

export const Default: Story = {
    name: 'Default',
    play: async ({ canvasElement, step }) => {
        const canvas = within(canvasElement);
        const dropdownWidget = canvas.getByText('Select an item');
        const selectItemAndAssert = async (itemLabel: string) => {
            await userEvent.click(dropdownWidget);

            const dropdownItem = canvas.getByText(itemLabel, { selector: '.ids-dropdown__item-label' });
            const firstItem = canvas.getByText('Item 1', { selector: '.ids-dropdown__item-label' });

            await expect(document.activeElement).toBe(firstItem.closest('li'));

            await userEvent.click(dropdownItem);

            const selectedInfo = canvas.getByText(itemLabel, { selector: 'div' });

            await expect(selectedInfo).toBeVisible();
            await expect(() => {
                canvas.getByText('Item 2', { selector: 'div' });
            }).toThrowError();
        };

        await step('Select first item on list', async () => {
            await selectItemAndAssert('Item 1');
        });

        await step('Select last item on list', async () => {
            await selectItemAndAssert('Item 3');
        });

        await step('Open dropdown and close without choosing item', async () => {
            await userEvent.click(dropdownWidget);

            const dropdownItem = canvas.getByText('Item 1', { selector: '.ids-dropdown__item-label' });

            await expect(dropdownItem).toBeVisible();
            await userEvent.click(canvasElement);
            await expect(() => {
                canvas.getByText('Item 1', { selector: '.ids-dropdown__item-label' });
            }).toThrowError();
        });
    },
};

export const ManyItems: Story = {
    name: 'Many Items',
    args: {
        items: [
            { id: '1', label: 'Item 1' },
            { id: '2', label: 'Item 2' },
            { id: '3', label: 'Item 3' },
            { id: '4', label: 'Item 4' },
            { id: '5', label: 'Item 5' },
            { id: '6', label: 'Item 6' },
            { id: '7', label: 'Item 7' },
            { id: '8', label: 'Item 8' },
            { id: '9', label: 'Item 9' },
            { id: '10', label: 'Item 10' },
            { id: '11', label: 'Item 11' },
            { id: '12', label: 'Item 12' },
        ],
    },
    play: async ({ canvasElement, step }) => {
        const ALL_ITEMS_COUNT = 12;
        const ITEMS_WITH_1_COUNT = 4;

        const canvas = within(canvasElement);
        const dropdownWidget = canvas.getByText('Select an item');

        await step('Search for items with "Item 1"', async () => {
            await userEvent.click(dropdownWidget);

            const visibleItemsAll = canvas.queryAllByText('Item ', { selector: '.ids-dropdown__item-label', exact: false });
            const searchInput = canvas.getByRole('textbox');

            await expect(document.activeElement).toBe(searchInput);
            await expect(visibleItemsAll).toHaveLength(ALL_ITEMS_COUNT);

            await userEvent.type(searchInput, 'Item 1');

            const visibleItemsFiltered = canvas.queryAllByText('Item ', { selector: '.ids-dropdown__item-label', exact: false });

            await expect(visibleItemsFiltered).toHaveLength(ITEMS_WITH_1_COUNT);
        });

        await step('Check if search is cleared after closing dropdown', async () => {
            await userEvent.click(canvasElement);
            await userEvent.click(dropdownWidget);

            const visibleItemsAll = canvas.queryAllByText('Item ', { selector: '.ids-dropdown__item-label', exact: false });
            const searchInput = canvas.getByRole('textbox');

            await expect(visibleItemsAll).toHaveLength(ALL_ITEMS_COUNT);
            await expect(searchInput).toHaveValue('');
        });
    },
};

export const Grouped: Story = {
    name: 'Grouped',
    args: {
        items: [
            { id: 'ungrouped', label: 'Ungrouped item' },
            {
                id: 'fruits',
                items: [
                    { id: 'apple', label: 'Apple' },
                    { id: 'banana', label: 'Banana' },
                ],
                label: 'Fruits',
            },
            {
                id: 'vegetables',
                items: [{ id: 'carrot', label: 'Carrot' }],
                label: 'Vegetables',
            },
        ],
    },
    play: async ({ canvasElement, step }) => {
        const GROUPS_COUNT = 2;
        const canvas = within(canvasElement);
        const dropdownWidget = canvas.getByText('Select an item');

        await step('Groups render with group semantics and headers are not focusable', async () => {
            await userEvent.click(dropdownWidget);

            const groups = canvasElement.querySelectorAll('.ids-dropdown__items .ids-dropdown__group');
            const fruitsLabel = canvas.getByText('Fruits', { selector: '.ids-dropdown__group-label' });
            const ungroupedItem = canvas.getByText('Ungrouped item', { selector: '.ids-dropdown__item-label' });

            await expect(groups).toHaveLength(GROUPS_COUNT);
            await expect(groups[0]).toHaveAttribute('aria-labelledby', fruitsLabel.id);
            await expect(fruitsLabel).not.toHaveAttribute('tabindex');
            await expect(document.activeElement).toBe(ungroupedItem.closest('li'));
        });

        await step('ArrowDown from the last ungrouped item lands on the first grouped item', async () => {
            await userEvent.keyboard('{ArrowDown}');

            const appleItem = canvas.getByText('Apple', { selector: '.ids-dropdown__item-label' });

            await expect(document.activeElement).toBe(appleItem.closest('li'));
        });

        await step('Enter selects the grouped item and the source select keeps its optgroup', async () => {
            await userEvent.keyboard('{Enter}');

            const selectedInfo = canvas.getByText('Apple', { selector: 'div' });
            const groupedOption = canvasElement.querySelector('select optgroup[label="Fruits"] option[value="apple"]');

            await expect(selectedInfo).toBeVisible();
            await expect(groupedOption).not.toBeNull();
        });
    },
};

export const NestedGroups: Story = {
    name: 'Nested Groups',
    args: {
        items: [
            { id: 'ungrouped', label: 'Ungrouped item' },
            {
                id: 'fruits',
                items: [
                    { id: 'apple', label: 'Apple' },
                    {
                        id: 'berries',
                        items: [
                            { id: 'cherry', label: 'Cherry' },
                            { id: 'raspberry', label: 'Raspberry' },
                        ],
                        label: 'Berries',
                    },
                ],
                label: 'Fruits',
            },
            {
                id: 'vegetables',
                items: [{ id: 'carrot', label: 'Carrot' }],
                label: 'Vegetables',
            },
        ],
    },
    play: async ({ canvasElement, step }) => {
        const TOP_LEVEL_GROUPS_COUNT = 2;
        const NESTED_GROUPS_COUNT = 1;
        const canvas = within(canvasElement);
        const dropdownWidget = canvas.getByText('Select an item');

        await step('A nested group renders inside its parent group with its own group semantics', async () => {
            await userEvent.click(dropdownWidget);

            const topLevelGroups = canvasElement.querySelectorAll('.ids-dropdown__items > .ids-dropdown__group');
            const nestedGroups = canvasElement.querySelectorAll('.ids-dropdown__group .ids-dropdown__group');
            const berriesLabel = canvas.getByText('Berries', { selector: '.ids-dropdown__group-label' });

            await expect(topLevelGroups).toHaveLength(TOP_LEVEL_GROUPS_COUNT);
            await expect(nestedGroups).toHaveLength(NESTED_GROUPS_COUNT);
            await expect(nestedGroups[0]).toHaveAttribute('aria-labelledby', berriesLabel.id);
        });

        await step('Arrow keys walk into the nested group, skipping both headers', async () => {
            await userEvent.keyboard('{ArrowDown}');
            await userEvent.keyboard('{ArrowDown}');

            const cherryItem = canvas.getByText('Cherry', { selector: '.ids-dropdown__item-label' });

            await expect(document.activeElement).toBe(cherryItem.closest('li'));
        });

        await step('Enter selects the nested item and the source select keeps it in the top-level optgroup', async () => {
            await userEvent.keyboard('{Enter}');

            const selectedInfo = canvas.getByText('Cherry', { selector: 'div' });
            const nestedOption = canvasElement.querySelector('select optgroup[label="Fruits"] option[value="cherry"]');

            await expect(selectedInfo).toBeVisible();
            await expect(nestedOption).not.toBeNull();
        });
    },
};

export const NestedGroupsSearch: Story = {
    name: 'Nested Groups Search',
    args: {
        items: [
            {
                id: 'colors',
                items: generateItemsArray(SEARCH_ITEMS_PER_GROUP).map((item) => ({
                    id: `color-${item.id}`,
                    label: `Color ${item.id}`,
                })),
                label: 'Colors',
            },
            {
                id: 'shapes',
                items: [
                    {
                        id: 'flat-shapes',
                        items: generateItemsArray(SEARCH_ITEMS_PER_GROUP).map((item) => ({
                            id: `flat-shape-${item.id}`,
                            label: `Flat shape ${item.id}`,
                        })),
                        label: 'Flat shapes',
                    },
                    {
                        id: 'solid-shapes',
                        items: generateItemsArray(SEARCH_ITEMS_PER_GROUP).map((item) => ({
                            id: `solid-shape-${item.id}`,
                            label: `Solid shape ${item.id}`,
                        })),
                        label: 'Solid shapes',
                    },
                ],
                label: 'Shapes',
            },
        ],
    },
    play: async ({ canvasElement, step }) => {
        const canvas = within(canvasElement);
        const dropdownWidget = canvas.getByText('Select an item');

        await step('Search keeps the matching nested group together with its parent group', async () => {
            await userEvent.click(dropdownWidget);

            const searchInput = canvas.getByRole('textbox');

            await userEvent.type(searchInput, 'Solid');

            await expect(canvasElement.querySelectorAll('.ids-dropdown__items > .ids-dropdown__group')).toHaveLength(
                SINGLE_MATCHING_GROUP_COUNT,
            );
            await expect(canvasElement.querySelectorAll('.ids-dropdown__group .ids-dropdown__group')).toHaveLength(
                SINGLE_MATCHING_GROUP_COUNT,
            );
            await expect(canvas.getByText('Shapes', { selector: '.ids-dropdown__group-label' })).toBeVisible();
            await expect(canvas.getByText('Solid shapes', { selector: '.ids-dropdown__group-label' })).toBeVisible();
            await expect(canvas.queryByText('Flat shapes', { selector: '.ids-dropdown__group-label' })).toBeNull();
            await expect(canvas.queryByText('Colors', { selector: '.ids-dropdown__group-label' })).toBeNull();
        });

        await step('A term matching nothing hides every group and shows the no-results message', async () => {
            const searchInput = canvas.getByRole('textbox');

            await userEvent.clear(searchInput);
            await userEvent.type(searchInput, 'zzz');

            await expect(canvasElement.querySelectorAll('.ids-dropdown__group')).toHaveLength(0);
            await expect(canvasElement.querySelector('.ids-dropdown__no-results')).not.toBeNull();
        });
    },
};

export const GroupedSearch: Story = {
    name: 'Grouped Search',
    args: {
        items: [
            {
                id: 'colors',
                items: generateItemsArray(SEARCH_ITEMS_PER_GROUP, { label: 'Color' }).map((item) => ({
                    ...item,
                    id: `color-${item.id}`,
                    label: `Color ${item.id}`,
                })),
                label: 'Colors',
            },
            {
                id: 'shapes',
                items: generateItemsArray(SEARCH_ITEMS_PER_GROUP, { label: 'Shape' }).map((item) => ({
                    ...item,
                    id: `shape-${item.id}`,
                    label: `Shape ${item.id}`,
                })),
                label: 'Shapes',
            },
            {
                id: 'sizes',
                items: generateItemsArray(SEARCH_ITEMS_PER_GROUP, { label: 'Size' }).map((item) => ({
                    ...item,
                    id: `size-${item.id}`,
                    label: `Size ${item.id}`,
                })),
                label: 'Sizes',
            },
        ],
    },
    play: async ({ canvasElement, step }) => {
        const canvas = within(canvasElement);
        const dropdownWidget = canvas.getByText('Select an item');

        await step('Search keeps only the groups with a matching item', async () => {
            await userEvent.click(dropdownWidget);

            const searchInput = canvas.getByRole('textbox');

            await expect(canvasElement.querySelectorAll('.ids-dropdown__items .ids-dropdown__group')).toHaveLength(SEARCH_GROUPS_COUNT);

            await userEvent.type(searchInput, 'Shape');

            await expect(canvasElement.querySelectorAll('.ids-dropdown__items .ids-dropdown__group')).toHaveLength(
                SINGLE_MATCHING_GROUP_COUNT,
            );
            await expect(canvas.getByText('Shapes', { selector: '.ids-dropdown__group-label' })).toBeVisible();
        });

        await step('A term matching nothing shows the no-results message', async () => {
            const searchInput = canvas.getByRole('textbox');

            await userEvent.clear(searchInput);
            await userEvent.type(searchInput, 'zzz');

            const noResults = canvasElement.querySelector('.ids-dropdown__no-results');

            await expect(canvasElement.querySelectorAll('.ids-dropdown__items .ids-dropdown__group')).toHaveLength(0);
            await expect(noResults).not.toBeNull();
            await expect(noResults?.textContent).not.toBe('');
        });

        await step('Clearing the term restores every group', async () => {
            const searchInput = canvas.getByRole('textbox');

            await userEvent.clear(searchInput);

            await expect(canvasElement.querySelectorAll('.ids-dropdown__items .ids-dropdown__group')).toHaveLength(SEARCH_GROUPS_COUNT);
            await expect(canvasElement.querySelector('.ids-dropdown__no-results')).toBeNull();
        });
    },
};

export const Small: Story = {
    name: 'Small',
    args: {
        size: DropdownSize.Small,
        value: 'value1',
    },
    play: async ({ canvasElement, step }) => {
        const dropdown = canvasElement.querySelector('.ids-dropdown');
        const widget = canvasElement.querySelector('.ids-dropdown__widget');

        await step('Small input dropdown keeps the input chrome at 32px', async () => {
            await expect(dropdown).toHaveClass('ids-dropdown--small');
            await expect(widget).toHaveClass('ids-input');
            await expect(widget?.getBoundingClientRect().height).toBe(SMALL_WIDGET_HEIGHT);
        });
    },
};

export const OpensAboveBelowViewportInset: Story = {
    name: 'Opens above below viewport inset',
    args: {
        items: generateItemsArray(BOUNDARY_ITEMS_COUNT),
    },
    decorators: [ViewportInsetDecorator],
    parameters: {
        insetTop: TALL_INSET_TOP,
        layout: 'fullscreen',
    },
    play: async ({ canvasElement, step }) => {
        const canvas = within(canvasElement);

        await step('Items container ends below the header set as the viewport inset', async () => {
            const itemsContainer = await openDropdown(canvasElement, 'top-start');

            await expectBelowHeader(canvasElement, itemsContainer);
        });

        await step('Filtering the items keeps the items container below the header', async () => {
            await userEvent.type(canvas.getByRole('textbox'), SEARCH_TERM);

            await expectBelowHeader(canvasElement, getElement(canvasElement, '.ids-dropdown__items-container'));
        });
    },
};

export const OpensBelowWhenViewportInsetLeavesNoRoomAbove: Story = {
    name: 'Opens below when viewport inset leaves no room above',
    args: {
        items: generateItemsArray(BOUNDARY_ITEMS_COUNT),
    },
    decorators: [ViewportInsetDecorator],
    parameters: {
        contentStyle: { justifyContent: 'flex-start' },
        insetTop: TALL_INSET_TOP,
        layout: 'fullscreen',
    },
    play: async ({ canvasElement, step }) => {
        await step('Space covered by the viewport inset does not count as space above', async () => {
            await openDropdown(canvasElement, 'bottom-start');
        });
    },
};

export const KeepsPlacementAboveWhileFiltering: Story = {
    name: 'Keeps placement above while filtering',
    args: {
        items: generateItemsArray(BOUNDARY_ITEMS_COUNT),
    },
    decorators: [ViewportInsetDecorator],
    parameters: {
        contentHeight: FILTERING_CONTENT_HEIGHT,
        contentStyle: { justifyContent: 'center', paddingTop: VIEWPORT_INSET_CONTENT_PADDING + SPACE_ABOVE_SURPLUS },
        layout: 'fullscreen',
    },
    play: async ({ canvasElement, step }) => {
        const canvas = within(canvasElement);

        await step('Filtering measures the list without the clamped height and keeps it above', async () => {
            const itemsContainer = await openDropdown(canvasElement, 'top-start');

            await userEvent.type(canvas.getByRole('textbox'), SEARCH_TERM);

            await expect(itemsContainer).toHaveAttribute('data-popper-placement', 'top-start');
            await expectBelowHeader(canvasElement, itemsContainer);
        });
    },
};

export const MaxVisibleItemsWhenOpenedAbove: Story = {
    name: 'Max visible items when opened above',
    args: {
        items: generateItemsArray(CAPPED_ITEMS_COUNT),
    },
    decorators: [ViewportInsetDecorator],
    parameters: {
        layout: 'fullscreen',
    },
    play: async ({ canvasElement, step }) => {
        await step('Items list keeps the max visible items limit', async () => {
            await openDropdown(canvasElement, 'top-start');

            const itemsListRect = getElement(canvasElement, '.ids-dropdown__items').getBoundingClientRect();
            const fullyVisibleItems = [...canvasElement.querySelectorAll('.ids-dropdown__item')].filter((item) => {
                const { top, bottom } = item.getBoundingClientRect();

                return top >= itemsListRect.top && bottom <= itemsListRect.bottom;
            });

            await expect(fullyVisibleItems).toHaveLength(DEFAULT_MAX_VISIBLE_ITEMS);
        });
    },
};
