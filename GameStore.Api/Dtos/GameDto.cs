namespace GameStore.Api.Dtos;

// A DTO (Data Transfer Object) is a contract between the client and the server since it represents
// a shared agreement about how data will be transfered and used.
public record GameDto(
    int Id,
    string Name,
    string Genre,
    decimal Price,
    DateOnly ReleaseDate
);
