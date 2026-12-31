import type { components } from "./schema";

type S = components["schemas"];

export type LibraryItem = S["LibraryItemOut"];
export type LibraryStatus = S["LibraryStatus"];
export type LibraryUpdate = S["LibraryUpdateIn"];
export type LibrarySort = S["LibrarySort"];
export type LibraryPage = S["Page_LibraryItemOut_"];

export type UpNextItem = S["UpNextItem"];
export type CalendarItem = S["CalendarItem"];
export type EpisodeState = S["EpisodeState"];
export type Season = S["SeasonOut"];
export type SeasonEpisode = S["SeasonEpisode"];
export type ReleaseItem = S["ReleaseItem"];
export type Releases = S["Releases"];
export type WatchPeriod = S["WatchPeriod"];
export type WatchBucket = S["WatchBucket"];
export type WatchStats = S["WatchStats"];

export type CatalogItem = S["CatalogItem"];
export type CatalogPage = S["Page_CatalogItem_"];
export type CatalogSort = S["CatalogSort"];
export type Genre = S["Genre"];

export type TitleCategory = S["TitleCategory"];
export type TitleFull = S["TitleFull"];
export type TitlePage = S["TitlePageOut"];
export type TitleSearchItem = S["TitleSearchItem"];

export type Review = S["ReviewOut"];
export type ReviewPut = S["ReviewPutIn"];
export type ReviewSaved = S["ReviewSavedOut"];
export type ReviewPage = S["Page_ReviewOut_"];

export type Comment = S["CommentOut"];
export type CommentPage = S["Page_CommentOut_"];
export type CommentIn = S["CommentIn"];
export type Like = S["LikeOut"];

export type FeedPage = S["FeedPage"];
export type FeedKind = S["FeedKind"];
export type FeedItem = FeedPage["items"][number];

export type Notification = S["NotificationOut"];
export type NotificationPage = S["NotificationPage"];
export type UnreadCount = S["UnreadCount"];

export type User = S["UserOut"];
export type UserShort = S["UserShort"];
export type UserListItem = S["UserListItem"];
export type UserListPage = S["Page_UserListItem_"];
export type UserUpdate = S["UserUpdateIn"];
export type Visibility = S["Visibility"];
export type Profile = S["ProfileOut"];
export type ProfileStats = S["ProfileStats"];
export type TokenPair = S["TokenPair"];
export type RegisterIn = S["RegisterIn"];
export type LoginIn = S["LoginIn"];
export type ChangePasswordIn = S["ChangePasswordIn"];
