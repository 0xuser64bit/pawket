import { Card } from "@/components/pk";
import type { PetStory } from "@/lib/pet/story";

/**
 * The Passport's narrative view. Every chapter is derived from the same
 * record above it; nothing here is stored or promised beyond the totals.
 */
export function StoryCard({ story }: { story: PetStory }) {
  return (
    <Card>
      <div className="pk-story">
        <div className="pk-story__head">
          <p className="label pk-faint">The record, told</p>
          <h2 className="title">The story so far</h2>
        </div>
        <p className="body-lg pk-story__lead">{story.lead}</p>
        <ol className="pk-story__chapters">
          {story.chapters.map((chapter) => (
            <li key={chapter.id} className="pk-story__chapter">
              <span className="label pk-faint">{chapter.kicker}</span>
              <h3 className="title">{chapter.title}</h3>
              <p className="body-sm pk-muted">{chapter.line}</p>
            </li>
          ))}
        </ol>
        <p className="caption pk-faint">
          Read from the Passport: lifetime totals and the last eight cares, never a guessed history.
        </p>
      </div>
    </Card>
  );
}
