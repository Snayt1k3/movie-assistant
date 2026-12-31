import enum


class Genre(enum.StrEnum):
    action = "action"
    adventure = "adventure"
    animation = "animation"
    comedy = "comedy"
    crime = "crime"
    detective = "detective"
    documentary = "documentary"
    drama = "drama"
    family = "family"
    fantasy = "fantasy"
    history = "history"
    horror = "horror"
    music = "music"
    reality = "reality"
    romance = "romance"
    scifi = "scifi"
    soap = "soap"
    thriller = "thriller"
    war = "war"
    western = "western"


# Как жанр записан в каталоге. У TMDB свои списки жанров для фильмов и для сериалов:
# «фантастика» и «фэнтези» у фильмов — это одно «НФ и Фэнтези» у сериалов
GENRE_NAMES: dict[Genre, tuple[str, ...]] = {
    Genre.action: ("боевик", "Боевик и Приключения"),
    Genre.adventure: ("приключения", "Боевик и Приключения"),
    Genre.animation: ("мультфильм",),
    Genre.comedy: ("комедия",),
    Genre.crime: ("криминал",),
    Genre.detective: ("детектив",),
    Genre.documentary: ("документальный",),
    Genre.drama: ("драма",),
    Genre.family: ("семейный", "Детский"),
    Genre.fantasy: ("фэнтези", "НФ и Фэнтези"),
    Genre.history: ("история",),
    Genre.horror: ("ужасы",),
    Genre.music: ("музыка",),
    Genre.reality: ("Реалити-шоу", "Ток-шоу"),
    Genre.romance: ("мелодрама",),
    Genre.scifi: ("фантастика", "НФ и Фэнтези"),
    Genre.soap: ("Мыльная опера",),
    Genre.thriller: ("триллер",),
    Genre.war: ("военный", "Война и Политика"),
    Genre.western: ("вестерн",),
}
