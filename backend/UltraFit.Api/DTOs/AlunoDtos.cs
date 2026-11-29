namespace UltraFit.Api.DTOs;

// O que a API recebe para CRIAR um aluno
// PlanoId é opcional: quando vem preenchido, o cadastro já cria a matrícula
// e a primeira mensalidade (Pendente) do plano escolhido.
public record AlunoCreateDto(string Nome, string Email, string Senha, string? Telefone, int? PlanoId = null);

// O que a API devolve quando alguém CONSULTA um aluno
//record é um tipo especial do C# pra classes que só carregam dados (mais enxuto que escrever uma class com todos os get; set;)
public record AlunoResponseDto(int Id, string Nome, string Email, string? Telefone, string Status, DateTime DataCadastro);