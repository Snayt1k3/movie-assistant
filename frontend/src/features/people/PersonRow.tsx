import { useId } from "react";
import { Link } from "react-router";
import type { UserListItem } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { ProBadge } from "../../components/ProBadge";
import { useSession } from "../auth/session";
import { FollowButton } from "../profile/FollowButton";
import { profilePath } from "../profile/paths";

type Props = {
  person: UserListItem;
  onFollowed: (isFollowing: boolean) => void;
  notify: (text: string) => void;
};

export function PersonRow({ person, onFollowed, notify }: Props) {
  const nameId = useId();
  const { session } = useSession();
  const isMe = session.kind === "authed" && session.user.id === person.id;
  return (
    <div className="flex items-center gap-3 py-3">
      <Link
        to={profilePath(person)}
        className="group focus-visible:outline-accent flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <Avatar user={person} size="row" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span
              id={nameId}
              className="text-text group-hover:text-accent truncate text-[15px] font-semibold transition-colors"
            >
              {person.display_name}
            </span>
            {/* На телефоне значок отнял бы место у имени, он есть в профиле */}
            {person.is_pro && (
              <span className="hidden sm:inline-flex">
                <ProBadge small />
              </span>
            )}
          </span>
          {person.username !== null && (
            <span className="block truncate text-sm">@{person.username}</span>
          )}
        </span>
      </Link>
      {!isMe && (
        <FollowButton
          profile={person}
          size="row"
          describedBy={nameId}
          onChanged={() => onFollowed(!person.is_following)}
          notify={notify}
        />
      )}
    </div>
  );
}
