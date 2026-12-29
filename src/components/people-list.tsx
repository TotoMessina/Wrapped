import Link from "next/link";
import { avatarUrl } from "@/lib/profile";
import type { Profile } from "@/lib/supabase/types";
import { Avatar } from "./avatar";

export function PeopleList({ people }: { people: Profile[] }) {
  return (
    <ul>
      {people.map((person) => (
        <li key={person.id}>
          <Link
            href={`/u/${person.username}`}
            className="flex items-center gap-3 px-5 py-2.5 hover:bg-surface md:rounded-xl md:px-3"
          >
            <Avatar
              username={person.username}
              src={avatarUrl(person.avatar_path)}
              className="size-12 text-xl"
            />
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-semibold">
                {person.display_name}
              </span>
              <span className="block truncate text-muted">
                @{person.username}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
