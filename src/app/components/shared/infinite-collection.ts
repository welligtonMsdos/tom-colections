import {
  afterRenderEffect,
  computed,
  ElementRef,
  linkedSignal,
  Signal,
} from '@angular/core';

const batchSize = 10;

export function createInfiniteCollection<T>(
  filteredItems: Signal<readonly T[]>,
  searchTerm: Signal<string>,
  isLoading: Signal<boolean>,
  loadMoreButton: Signal<ElementRef<HTMLButtonElement> | undefined>
) {
  const visibleLimit = linkedSignal(() => {
    searchTerm();
    return batchSize;
  });

  const visibleItems = computed(() =>
    filteredItems().slice(0, visibleLimit())
  );

  const hasMoreItems = computed(() =>
    visibleItems().length < filteredItems().length
  );

  function loadMore(): void {
    if (isLoading() || !hasMoreItems()) {
      return;
    }

    visibleLimit.update(limit =>
      Math.min(limit + batchSize, filteredItems().length)
    );
  }

  afterRenderEffect({
    read: (onCleanup) => {
      const button = loadMoreButton()?.nativeElement;
      const limit = visibleLimit();
      const term = searchTerm();

      if (!button || typeof IntersectionObserver === 'undefined') {
        return;
      }

      let active = true;
      const observer = new IntersectionObserver(entries => {
        if (
          active &&
          visibleLimit() === limit &&
          searchTerm() === term &&
          entries.some(entry => entry.isIntersecting)
        ) {
          loadMore();
        }
      });

      observer.observe(button);

      onCleanup(() => {
        active = false;
        observer.disconnect();
      });
    },
  });

  return { visibleItems, hasMoreItems, loadMore };
}
