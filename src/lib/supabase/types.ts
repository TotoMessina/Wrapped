export type Profile = {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_path: string | null;
  created_at: string;
};

export type Visibility = "private" | "friends" | "public";

type Author = Pick<Profile, "username" | "display_name" | "avatar_path">;

export type CategoryCard = Author & {
  id: string;
  owner_id: string;
  name: string;
  topic: string;
  color: string;
  visibility: Visibility;
  /** Sin validar: leer siempre con parseFields. */
  fields: unknown;
  created_at: string;
  review_count: number;
  average: number | null;
  /** Mi colaboración en la categoría, si me invitaron. */
  my_status: MemberStatus | null;
  can_write: boolean;
  member_count: number;
};

export type WrappedReview = {
  title: string;
  rating: number;
  category: string;
  color: string;
  /** En la base es una ruta; al mostrarse, un link temporal. */
  photo: string | null;
};

export type WrappedData = {
  count: number;
  average: number | null;
  prev_count: number;
  prev_average: number | null;
  /** Color y puntaje de cada reseña, en orden. */
  tiles: [string, number][];
  days: { on: string; count: number }[];
  categories: { name: string; color: string; count: number }[];
  top: WrappedReview[];
  worst: WrappedReview | null;
};

export type LinkKind = "view" | "template";
export type MemberStatus = "pending" | "accepted";

export type MemberCard = Author & {
  category_id: string;
  user_id: string;
  status: MemberStatus;
  created_at: string;
};

export type ReviewCard = Author & {
  id: string;
  category_id: string;
  author_id: string;
  title: string;
  rating: number;
  reviewed_on: string;
  body: string;
  /** Sin validar: leer siempre con parseValues. */
  field_values: unknown;
  image_paths: string[];
  created_at: string;
  category_name: string;
  color: string;
  visibility: Visibility;
  fields: unknown;
  topic: string;
  like_count: number;
  comment_count: number;
  liked: boolean;
  category_owner_id: string;
};

export type CommentCard = Author & {
  id: string;
  review_id: string;
  author_id: string;
  body: string;
  created_at: string;
};

export type NotificationCard = Author & {
  id: string;
  type: "follow" | "like" | "comment" | "invite" | "join";
  review_id: string | null;
  created_at: string;
  unread: boolean;
  review_title: string | null;
  comment_body: string | null;
  category_id: string | null;
  category_name: string | null;
};

export type ProfileSocial = {
  followers: number;
  following: number;
  reviews: number;
  i_follow: boolean;
  follows_me: boolean;
  i_blocked: boolean;
};

export type FeedPhase = "following" | "similar" | "others";
export type ReportTarget = "profile" | "review" | "comment";

type CategoryInput = Pick<
  CategoryCard,
  "name" | "topic" | "color" | "visibility" | "fields"
>;
type ReviewInput = Pick<
  ReviewCard,
  "title" | "rating" | "reviewed_on" | "body" | "field_values" | "image_paths"
>;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: never;
        Update: Partial<
          Pick<Profile, "username" | "display_name" | "bio" | "avatar_path">
        >;
        Relationships: [];
      };
      categories: {
        Row: CategoryInput & { id: string; owner_id: string };
        Insert: CategoryInput;
        Update: Partial<CategoryInput>;
        Relationships: [];
      };
      reviews: {
        Row: ReviewInput & { id: string; category_id: string };
        Insert: ReviewInput & { category_id: string };
        Update: Partial<ReviewInput>;
        Relationships: [];
      };
      category_links: {
        Row: { category_id: string; kind: LinkKind; token: string };
        Insert: { category_id: string; kind: LinkKind };
        Update: never;
        Relationships: [];
      };
      category_members: {
        Row: { category_id: string; user_id: string; status: MemberStatus };
        Insert: { category_id: string; user_id: string };
        Update: { status: "accepted" };
        Relationships: [];
      };
      follows: {
        Row: { follower_id: string; following_id: string };
        Insert: { following_id: string };
        Update: never;
        Relationships: [];
      };
      blocks: {
        Row: { blocker_id: string; blocked_id: string };
        Insert: { blocked_id: string };
        Update: never;
        Relationships: [];
      };
      likes: {
        Row: { review_id: string; user_id: string };
        Insert: { review_id: string };
        Update: never;
        Relationships: [];
      };
      comments: {
        Row: { id: string; review_id: string; author_id: string; body: string };
        Insert: { review_id: string; body: string };
        Update: never;
        Relationships: [];
      };
      reports: {
        Row: { id: string };
        Insert: {
          target_type: ReportTarget;
          target_id: string;
          reason: string;
          note: string;
        };
        Update: never;
        Relationships: [];
      };
    };
    Views: {
      member_cards: { Row: MemberCard; Relationships: [] };
      comment_cards: { Row: CommentCard; Relationships: [] };
      notification_cards: { Row: NotificationCard; Relationships: [] };
      category_cards: { Row: CategoryCard; Relationships: [] };
      review_cards: { Row: ReviewCard; Relationships: [] };
    };
    Functions: {
      delete_own_account: { Args: Record<string, never>; Returns: undefined };
      unread_notifications: { Args: Record<string, never>; Returns: number };
      mark_notifications_read: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      wrapped_months: {
        Args: { target: string | null };
        Returns: { month: string; count: number }[];
      };
      wrapped: {
        Args: {
          prev_on: string;
          start_on: string;
          end_on: string;
          target: string | null;
        };
        Returns: WrappedData;
      };
      profile_categories: {
        Args: { target: string };
        Returns: CategoryCard[];
      };
      shared_category: { Args: Record<string, never>; Returns: CategoryCard[] };
      template_by_token: {
        Args: { link: string };
        Returns: {
          name: string;
          color: string;
          fields: unknown;
          username: string;
        }[];
      };
      my_category_photos: { Args: { target?: string }; Returns: string[] };
      blocked_profiles: { Args: Record<string, never>; Returns: Profile[] };
      feed: {
        Args: {
          phase: FeedPhase;
          before_at?: string;
          before_id?: string;
          lim: number;
        };
        Returns: ReviewCard[];
      };
      profile_social: { Args: { target: string }; Returns: ProfileSocial[] };
      follow_list: {
        Args: { target: string; kind: "followers" | "following" };
        Returns: Profile[];
      };
      search_profiles: { Args: { q: string }; Returns: Profile[] };
      search_categories: { Args: { q: string }; Returns: CategoryCard[] };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
