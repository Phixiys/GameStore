using GameStore.Api.Data;
using GameStore.Api.Dtos;
using GameStore.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GameStore.Api.Endpoints;

public static class GamesEndpoints
{
  const string GetGameEndpointName = "GetGame";

  private static readonly List<GameDto> games = [
    new (1, "Street Fighter", "Fighting", 19.99m, new DateOnly(1991, 8, 30)),
    new (2, "Final Fantasy VII Rebirth", "RPG", 69.99m, new DateOnly(2024, 2, 29)),
    new (3, "Astro Bot", "Platformer", 59.99m, new DateOnly(2024, 9, 6)),
];

  public static void MapGamesEndpoints(this WebApplication app)
  {
    var group = app.MapGroup("/games").WithTags("Games");
    // GET /games
    group.MapGet("/", () => games);

    // GET /games/{id}
    group.MapGet("/{id}", (int id) =>
    {
      var game = games.Find(game => game.Id == id);
      return game is null ? Results.NotFound() : Results.Ok(game);
    })
      .WithName(GetGameEndpointName);

    // POST /games
    group.MapPost("/", async (CreateGameDto newGame, GameStoreContext dbContext) =>
    {
      Game game = new()
      {
        Name = newGame.Name,
        GenreId = newGame.GenreId,
        Price = newGame.Price,
        ReleaseDate = newGame.ReleaseDate
      };

      dbContext.Games.Add(game);
      await dbContext.SaveChangesAsync();

      GameDetailsDto gameDto = new(
          game.Id,
          game.Name,
          game.GenreId,
          game.Price,
          game.ReleaseDate
      );


      return Results.CreatedAtRoute(GetGameEndpointName, new { id = gameDto.Id }, gameDto);
    });

    // PUT /games/{id}
    group.MapPut("/{id}", (int id, UpdateGameDto updatedGame) =>
    {
      var index = games.FindIndex(game => game.Id == id);

      if (index == -1)
      {
        return Results.NotFound();
      }

      games[index] = new GameDto(
        id,
        updatedGame.Name,
        updatedGame.Genre,
        updatedGame.Price,
        updatedGame.ReleaseDate
      );
      return Results.NoContent();
    });

    // DELETE /games/{id}
    group.MapDelete("/{id}", (int id) =>
    {
      games.RemoveAll(game => game.Id == id);
      return Results.NoContent();
    });
  }
}
