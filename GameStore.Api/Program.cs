using GameStore.Api.Dtos;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

List<GameDto> games = [
    new (1, "Street Fighter", "Fighting", 19.99m, new DateOnly(1991, 8, 30)),
    new (2, "Final Fantasy VII Rebirth", "RPG", 69.99m, new DateOnly(2024, 2, 29)),
    new (3, "Astro Bot", "Platformer", 59.99m, new DateOnly(2024, 9, 6)),
];

// GET /games
app.MapGet("/games", () => games);

// GET /games/{id}
app.MapGet("/games/{id}", (int id) => games.Find(game => game.Id == id));

app.Run();
