'use client';

import { EyeOff } from 'lucide-react';
import { memo, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react';

import { Favicon } from '@/components/nav/favicon';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { cn } from '@/lib/utils';
import type { NavBookmark } from '@/types/nav';

/** Fire-and-forget click counter; never blocks the navigation. */
function reportClick(id: string) {
  void fetch('/api/click', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
    keepalive: true,
  }).catch(() => {});
}

/** Keep the same grid mounted when the admin session resolves. */
export const BookmarkGrid = memo(function BookmarkGrid({
  bookmarks,
  columns,
  isAdmin,
  aiEnabled,
  onEdit,
  onDelete,
  onRetag,
  highlightRegex,
  headingLevel,
}: {
  bookmarks: NavBookmark[];
  columns: number;
  isAdmin: boolean;
  aiEnabled: boolean;
  onEdit: (bookmark: NavBookmark) => void;
  onDelete: (bookmark: NavBookmark) => void;
  onRetag: (bookmark: NavBookmark) => void;
  highlightRegex: RegExp | null;
  headingLevel: 'h2' | 'h3';
}) {
  const style: CSSProperties & { '--card-columns': number } = {
    '--card-columns': columns,
  };
  const target = useRef<string | undefined>(undefined);
  const [selectedId, setSelectedId] = useState<string>();
  const selected = selectedId
    ? bookmarks.find((bookmark) => bookmark.id === selectedId)
    : undefined;

  // Radix also opens on touch long-press, before a native contextmenu event.
  function rememberTarget(event: SyntheticEvent) {
    target.current = event.target instanceof Element
      ? event.target.closest('a')?.dataset.bookmarkId
      : undefined;
  }

  return (
    <ContextMenu
      open={!!selected}
      onOpenChange={(open) => setSelectedId(open ? target.current : undefined)}
    >
      <ContextMenuTrigger
        asChild
        disabled={!isAdmin}
        style={{ WebkitTouchCallout: isAdmin ? 'none' : 'default' }}
        onContextMenu={isAdmin ? rememberTarget : undefined}
        onPointerDown={isAdmin ? rememberTarget : undefined}
      >
        <div className="bookmark-grid" style={style}>
          {bookmarks.map((bookmark) => (
            <BookmarkCard
              key={bookmark.id}
              bookmark={bookmark}
              headingLevel={headingLevel}
              highlightRegex={highlightRegex}
            />
          ))}
        </div>
      </ContextMenuTrigger>
      {selected ? (
        <ContextMenuContent className="w-40">
          <ContextMenuItem onSelect={() => onEdit(selected)}>
            编辑书签
          </ContextMenuItem>
          {aiEnabled ? (
            <ContextMenuItem onSelect={() => onRetag(selected)}>
              重打标签
            </ContextMenuItem>
          ) : null}
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" onSelect={() => onDelete(selected)}>
            删除书签
          </ContextMenuItem>
        </ContextMenuContent>
      ) : null}
    </ContextMenu>
  );
});

const BookmarkCard = memo(function BookmarkCard({
  bookmark,
  highlightRegex,
  headingLevel,
}: {
  bookmark: NavBookmark;
  highlightRegex: RegExp | null;
  headingLevel: 'h2' | 'h3';
}) {
  return (
    <a
      data-bookmark-id={bookmark.id}
      href={bookmark.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      onClick={() => reportClick(bookmark.id)}
      className={cn(
        'group flex h-full flex-col gap-2 rounded-card border border-border bg-card p-3 shadow-card',
        'transition-[transform,box-shadow,border-color] duration-150 ease-out',
        'hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-raised',
        'focus-visible:-translate-y-0.5 focus-visible:border-primary/40',
        bookmark.hidden && 'border-dashed bg-muted/35 shadow-none',
      )}
    >
      <div className="flex items-start gap-2.5">
        <Favicon
          hostname={bookmark.hostname}
          title={bookmark.title}
          iconUrl={bookmark.iconUrl}
          bookmarkId={bookmark.id}
          className="size-8"
        />
        <div className="min-w-0 flex-1">
          {headingLevel === 'h2' ? (
            <h2 className="flex items-center gap-1.5 truncate text-sm font-medium text-card-foreground">
              <CardTitle bookmark={bookmark} highlightRegex={highlightRegex} />
            </h2>
          ) : (
            <h3 className="flex items-center gap-1.5 truncate text-sm font-medium text-card-foreground">
              <CardTitle bookmark={bookmark} highlightRegex={highlightRegex} />
            </h3>
          )}
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {bookmark.hostname}
          </p>
        </div>
      </div>

      {bookmark.description ? (
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          <Highlighted text={bookmark.description} regex={highlightRegex} />
        </p>
      ) : null}

      {bookmark.tags.length > 0 ? (
        <div className="mt-auto flex flex-wrap gap-1 pt-1">
          {bookmark.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-sm bg-secondary px-1.5 py-0.5 text-[0.625rem] text-secondary-foreground"
            >
              {tag.name}
            </span>
          ))}
        </div>
      ) : null}
    </a>
  );
});

/** Card title content, shared by the h2 and h3 variants. */
function CardTitle({
  bookmark,
  highlightRegex,
}: {
  bookmark: NavBookmark;
  highlightRegex?: RegExp | null;
}) {
  return (
    <>
      <span className="truncate">
        <Highlighted text={bookmark.title} regex={highlightRegex} />
      </span>
      {bookmark.hidden ? (
        <EyeOff
          className="size-3.5 shrink-0 text-muted-foreground"
          aria-label="私有"
        />
      ) : null}
    </>
  );
}

/** Wraps case-insensitive regex matches of the query in a <mark>. */
function Highlighted({
  text,
  regex,
}: {
  text: string;
  regex?: RegExp | null;
}) {
  if (!regex) return <>{text}</>;

  // One capture group: split places matches at odd indices.
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="search-hit">
            {part}
          </mark>
        ) : part ? (
          <span key={i}>{part}</span>
        ) : null,
      )}
    </>
  );
}
