import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useId, useRef, useState } from "react";
import { AiOutlineExpandAlt, AiOutlineRotateRight } from "react-icons/ai";

import { highlightPageOverflow } from "./support/highlightPageOverflow";
import styles from "./ResponsivePreview.module.css";

// The comparison frames set their own size, so all widths can share the same screen fixture.
const screens = [
  "Deck List",
  "Deck Create",
  "Deck Edit",
  "Deck Import",
  "Deck View",
  "Card List",
  "Card Create",
  "Card Edit",
  "Card View",
  "Study Start",
  "Study Session",
  "Study Answer",
  "Study Completion",
  "Study History",
  "Account",
  "Account Linked",
  "Settings",
  "Not Found",
].map((name) => ({
  name: `Screen / ${name}`,
  id: `integration-screens-phone-375x812--${name.toLowerCase().replaceAll(" ", "-")}`,
  fixed: "Screen data is local to each frame. Deck names, card text and tags keep their original language.",
}));

const stories = [
  { name: "DeckList / Long", id: "pages-deck-list-decklist--long", fixed: "Deck names stay in English." },
  {
    name: "StudySessionStart / Long",
    id: "pages-study-session-start-studysessionstart--long",
    fixed: "The deck name and tags stay in English.",
  },
  {
    name: "CardPlayer / Default",
    id: "features-card-player-cardplayer--default",
    fixed: "Card text stays in English. Playback controls use fixed story state.",
  },
  {
    name: "CardFields / Long Content",
    id: "features-card-form-cardfields--long-content",
    fixed: "Card text, tags and the Save button stay in English.",
    darkArg: true,
  },
  {
    name: "ActionsMenu / Open",
    id: "shared-navigation-actionsmenu--open",
    fixed: "The menu stays open. All labels are fixed in English.",
  },
  ...screens,
] as const;

const presets = [
  { id: "compact", width: 320, height: 568 },
  { id: "phone", width: 375, height: 812 },
  { id: "tablet", width: 768, height: 1024 },
  { id: "desktop", width: 1280, height: 800 },
];

type Viewport = { id: string; width: number; height: number };

function rotate({ id, width, height }: Viewport) {
  return { id, width: height, height: width };
}

interface FrameProps {
  width: number;
  height: number;
  src: string;
  name: string;
  textSize: string;
  highlight: boolean;
  onInspect: (() => void) | undefined;
}

function Frame({ src, name, width, height, textSize, highlight, onInspect }: FrameProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(width);
  const [doc, setDoc] = useState<Document | null>(null);
  const [overflow, setOverflow] = useState("");
  const scale = Math.min(1, available / width);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setAvailable(entry.contentRect.width);
    });
    if (viewport.current) observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    doc?.documentElement.style.setProperty("font-size", textSize);
  }, [doc, textSize]);

  useEffect(() => {
    if (doc && highlight) return highlightPageOverflow(doc, setOverflow);
    return undefined;
  }, [doc, highlight]);

  return (
    <figure className={styles.frame} style={{ maxWidth: width }}>
      <figcaption>
        {onInspect ? (
          <button type="button" title="Inspect at this size" onClick={onInspect}>
            {width} × {height} px <AiOutlineExpandAlt aria-hidden="true" />
          </button>
        ) : (
          <strong>
            {width} × {height} px
          </strong>
        )}
        <span>{Math.round(scale * 100)}% scale</span>
        {highlight && doc ? (
          <span className={overflow ? styles.warning : undefined}>{overflow || "No page overflow"}</span>
        ) : null}
      </figcaption>
      <div className={styles.viewport} ref={viewport} style={{ aspectRatio: `${width} / ${height}` }}>
        <iframe
          title={`${name} at ${width} × ${height}`}
          src={src}
          width={width}
          height={height}
          style={{ transform: `scale(${scale})` }}
          onLoad={(event) => setDoc(event.currentTarget.contentDocument)}
        />
      </div>
    </figure>
  );
}

function Preview() {
  const textSizeHint = useId();
  const [storyId, setStoryId] = useState<string>(stories[0].id);
  const [locale, setLocale] = useState("en");
  const [theme, setTheme] = useState("light");
  const [textSize, setTextSize] = useState("100%");
  const [highlight, setHighlight] = useState(false);
  const [rotated, setRotated] = useState(false);
  const [custom, setCustom] = useState(false);
  const [size, setSize] = useState({ id: "custom", width: 639, height: 800 });
  const story = stories.find(({ id }) => id === storyId) ?? stories[0];
  const query = new URLSearchParams({ id: story.id, viewMode: "story", globals: `theme:${theme};locale:${locale}` });
  if ("darkArg" in story) query.set("args", `dark:${theme === "dark"}`);
  const src = `./iframe.html?${query}`;
  const sizes = custom ? [size] : rotated ? presets.map(rotate) : presets;

  function inspect(dimensions: Viewport) {
    setSize(dimensions);
    setCustom(true);
  }

  return (
    <main className={styles.preview}>
      <header>
        <h1>Responsive Preview</h1>
        <div className={styles.controls}>
          <label>
            Story
            <select value={story.id} onChange={(event) => setStoryId(event.target.value)}>
              {stories.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Language
            <select value={locale} onChange={(event) => setLocale(event.target.value)}>
              <option value="en">English</option>
              <option value="ja">日本語</option>
            </select>
          </label>
          <label>
            Theme
            <select value={theme} onChange={(event) => setTheme(event.target.value)}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <label>
            Text size
            <select
              aria-describedby={textSizeHint}
              value={textSize}
              onChange={(event) => setTextSize(event.target.value)}
            >
              <option>100%</option>
              <option>150%</option>
              <option>200%</option>
            </select>
          </label>
        </div>
        <p>{story.fixed}</p>
        <p id={textSizeHint}>Text size scales rem-based styles. Breakpoints stay at the same widths.</p>
      </header>
      <div className={styles.toolbar}>
        <div className={styles.modes}>
          <button type="button" aria-pressed={!custom} onClick={() => setCustom(false)}>
            Compare widths
          </button>
          <button type="button" aria-pressed={custom} onClick={() => setCustom(true)}>
            Custom width
          </button>
        </div>
        <button type="button" onClick={() => (custom ? setSize(rotate(size)) : setRotated(!rotated))}>
          <AiOutlineRotateRight aria-hidden="true" /> Rotate
        </button>
        <label>
          <input type="checkbox" checked={highlight} onChange={(event) => setHighlight(event.target.checked)} />
          Highlight page overflow
        </label>
      </div>
      {custom ? (
        <label className={styles.slider}>
          Width
          <input
            type="range"
            min={240}
            max={1920}
            value={size.width}
            aria-valuetext={`${size.width} px`}
            onChange={(event) => setSize({ ...size, width: event.target.valueAsNumber })}
          />
          <span aria-hidden="true">{size.width} px</span>
        </label>
      ) : null}
      <div className={custom ? styles.single : styles.comparison}>
        {sizes.map((dimensions) => (
          <Frame
            key={`${src}-${dimensions.id}`}
            width={dimensions.width}
            height={dimensions.height}
            name={story.name}
            src={src}
            textSize={textSize}
            highlight={highlight}
            onInspect={custom ? undefined : () => inspect(dimensions)}
          />
        ))}
      </div>
    </main>
  );
}

export default {
  title: "Catalog/Responsive Preview",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export const ResponsivePreview: StoryObj = { render: () => <Preview /> };
