import type { Chapter } from "./lib/story";
import StoryMotion from "./story-motion";

export default function CalendarStory({ chapters }: { chapters: Chapter[] }) {
  return (
    <section className="calendar-story" aria-labelledby="story-title">
      <h2 id="story-title">Why dates differ</h2>
      <div className="story-chapters">
        {chapters.map(({ id, title, body, sourceUrl, sourceLabel }) => (
          <article className="story-chapter" key={id}>
            <span className="story-rule" aria-hidden="true" />
            <h3>{title}</h3>
            <p>{body}</p>
            <a href={sourceUrl}>{sourceLabel} <span aria-hidden="true">↗</span></a>
          </article>
        ))}
      </div>
      <StoryMotion />
    </section>
  );
}
