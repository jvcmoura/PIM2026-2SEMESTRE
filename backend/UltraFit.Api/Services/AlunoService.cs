using UltraFit.Api.Data;
using UltraFit.Api.DTOs;
using UltraFit.Api.Models;
using UltraFit.Api.Repositories;

namespace UltraFit.Api.Services;

public interface IAlunoService
{
    Task<List<AlunoResponseDto>> GetAllAsync();
    Task<AlunoResponseDto?> GetByIdAsync(int id);
    Task<AlunoResponseDto> CreateAsync(AlunoCreateDto dto);
    Task<AlunoResponseDto?> UpdateAsync(int id, AlunoCreateDto dto);
    Task<bool> DeleteAsync(int id);
}

public class AlunoService : IAlunoService
{
    // Prazo para pagar a primeira mensalidade de quem se cadastra com plano
    private const int DiasParaPrimeiroVencimento = 7;

    private readonly IAlunoRepository _repository;
    private readonly IPlanoRepository _planoRepository;
    private readonly IMatriculaRepository _matriculaRepository;
    private readonly IPagamentoRepository _pagamentoRepository;
    private readonly ApplicationDbContext _context;

public async Task<AlunoResponseDto?> UpdateAsync(int id, AlunoCreateDto dto)
{
    var aluno = await _repository.GetByIdAsync(id);
    if (aluno is null) return null;

    aluno.Nome = dto.Nome;
    aluno.Email = dto.Email;
    aluno.Telefone = dto.Telefone;
    aluno.SenhaHash = BCrypt.Net.BCrypt.HashPassword(dto.Senha);

    await _repository.UpdateAsync(aluno);
    return ToDto(aluno);
}

public async Task<bool> DeleteAsync(int id)
{
    var aluno = await _repository.GetByIdAsync(id);
    if (aluno is null) return false;

    await _repository.DeleteAsync(aluno);
    return true;
}

    public AlunoService(
        IAlunoRepository repository,
        IPlanoRepository planoRepository,
        IMatriculaRepository matriculaRepository,
        IPagamentoRepository pagamentoRepository,
        ApplicationDbContext context)
    {
        _repository = repository;
        _planoRepository = planoRepository;
        _matriculaRepository = matriculaRepository;
        _pagamentoRepository = pagamentoRepository;
        _context = context;
    }

    public async Task<List<AlunoResponseDto>> GetAllAsync()
    {
        var alunos = await _repository.GetAllAsync();
        return alunos.Select(ToDto).ToList();
    }

    public async Task<AlunoResponseDto?> GetByIdAsync(int id)
    {
        var aluno = await _repository.GetByIdAsync(id);
        return aluno is null ? null : ToDto(aluno);
    }

    public async Task<AlunoResponseDto> CreateAsync(AlunoCreateDto dto)
    {
        var existente = await _repository.GetByEmailAsync(dto.Email);
        if (existente is not null)
            throw new InvalidOperationException("Já existe um aluno cadastrado com esse e-mail.");

        // Valida o plano antes de gravar qualquer coisa
        Plano? plano = null;
        if (dto.PlanoId is int planoId)
        {
            plano = await _planoRepository.GetByIdAsync(planoId);
            if (plano is null || !plano.Ativo)
                throw new InvalidOperationException("Plano não encontrado.");
        }

        var aluno = new Aluno
        {
            Nome = dto.Nome,
            Email = dto.Email,
            SenhaHash = BCrypt.Net.BCrypt.HashPassword(dto.Senha),
            Telefone = dto.Telefone
        };

        // Aluno, matrícula e primeira mensalidade numa única transação:
        // se qualquer passo falhar, nada fica gravado pela metade.
        await using var transacao = await _context.Database.BeginTransactionAsync();

        await _repository.AddAsync(aluno);

        if (plano is not null)
        {
            var hoje = DateTime.Today;

            var matricula = new Matricula
            {
                AlunoId = aluno.Id,
                PlanoId = plano.Id,
                DataInicio = hoje,
                DataFim = hoje.AddMonths(plano.DuracaoMeses),
                Status = "Ativa"
            };
            await _matriculaRepository.AddAsync(matricula);

            await _pagamentoRepository.AddAsync(new Pagamento
            {
                AlunoId = aluno.Id,
                MatriculaId = matricula.Id,
                Valor = plano.Valor,
                DataVencimento = hoje.AddDays(DiasParaPrimeiroVencimento),
                Status = "Pendente"
            });
        }

        await transacao.CommitAsync();
        return ToDto(aluno);
    }

    private static AlunoResponseDto ToDto(Aluno a) =>
        new(a.Id, a.Nome, a.Email, a.Telefone, a.Status, a.DataCadastro);
}