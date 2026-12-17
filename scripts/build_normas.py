"""Gera os dados da página de normas a partir da planilha da Equipe C.

Uso:
    python scripts/build_normas.py caminho/da/planilha_P1.xlsx

Lê as abas BASE_P1, ALERTAS_NORMATIVOS e PENDENCIAS e grava
    data/normas/norms.json
    data/normas/alertas.json
    data/normas/pendencias.json
Depois é só subir esses três arquivos para o GitHub (pasta data/normas).
"""
import json
import sys
from datetime import date, datetime
from pathlib import Path

import openpyxl

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "data" / "normas"

ABAS = {
    "norms.json": ("BASE_P1", "ID", [
        "ID", "Frente", "Esfera", "UF/Município", "Título oficial", "Tipo", "Órgão emissor", "Número/Ano",
        "Data de publicação", "Situação", "Tema", "Elo da cadeia", "Resumo do requisito", "Criticidade",
        "Relação com BPF/APPCC", "Link oficial", "Status da análise", "Situação jurídica", "Aplicabilidade",
        "Observações", "Motivo da retirada/inativação"]),
    "alertas.json": ("ALERTAS_NORMATIVOS", "Código", [
        "Código", "ID P1", "Tipo de alerta", "Descrição", "Data de identificação", "Impacto em P2/P3",
        "Responsável", "Status"]),
    "pendencias.json": ("PENDENCIAS", "Código", [
        "Código", "ID P1", "Descrição", "Criticidade", "Responsável", "Prazo", "Status", "Decisão"]),
}


def valor(v):
    if isinstance(v, datetime):
        return v.date().isoformat()
    if isinstance(v, date):
        return v.isoformat()
    if isinstance(v, float) and v.is_integer():
        return int(v)
    if isinstance(v, str):
        v = v.strip()
        return v or None
    return v


def ler_aba(wb, nome, chave, colunas):
    aba = next((wb[s] for s in wb.sheetnames if s.strip().upper() == nome), None)
    if aba is None:
        sys.exit(f"A planilha não tem a aba {nome}.")
    linhas = aba.iter_rows(values_only=True)
    cab = [str(c).strip() if c is not None else "" for c in next(linhas)]
    if chave not in cab:
        sys.exit(f"A aba {nome} não tem a coluna {chave}.")
    saida = []
    for lin in linhas:
        reg = {}
        for c, v in zip(cab, lin):
            if c in colunas:
                v = valor(v)
                if v is not None and not (isinstance(v, str) and v.startswith("=")):
                    reg[c] = v
        if reg.get(chave):
            saida.append(reg)
    return saida


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    wb = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
    SAIDA.mkdir(parents=True, exist_ok=True)
    for arquivo, (aba, chave, colunas) in ABAS.items():
        regs = ler_aba(wb, aba, chave, colunas)
        (SAIDA / arquivo).write_text(json.dumps(regs, ensure_ascii=False, indent=0), encoding="utf-8")
        print(f"{arquivo}: {len(regs)} registros da aba {aba}")


if __name__ == "__main__":
    main()
