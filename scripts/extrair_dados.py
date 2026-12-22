"""Extrai as ordens de serviço da aba BASE_PCP_CARTEIRA do backlog_manut.xlsx para data/ordens.js.

Uso: python3 scripts/extrair_dados.py ../backlog_manut.xlsx
Gera um arquivo JS compacto (colunas + dicionário de strings) carregado pelo painel.

Opção de teste: --pendente-com-data-executada
  Linhas PENDENTE que já têm DATA_EXEC passam a EXECUTADO (a planilha não é alterada).
  Para voltar ao original, gere de novo sem a opção.

Mapeamento (coluna da planilha -> campo do painel):
  DATA_EXEC vira "prog" (data programada) quando a OS está PENDENTE
  e "exec" (data de execução) quando está EXECUTADO.
"""
import json, sys, datetime as dt
from pathlib import Path
import pandas as pd

ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
TESTE_PEND_DATA = "--pendente-com-data-executada" in sys.argv
SRC = Path(ARGS[0] if ARGS else Path(__file__).resolve().parents[2] / "backlog_manut.xlsx")
OUT = Path(__file__).resolve().parents[1] / "data" / "ordens.js"
SHEET = "BASE_PCP_CARTEIRA"

# campo do painel -> coluna da planilha
COLS = {
    "os": "OS_CORRECAO",
    "classificacao": "CLASSIFICACAO",
    "executor": "RECURSO_EXECUTOR",
    "regiao": "REGIAO",
    "alim": "ALIMENTADOR",
    "chave": "CH_DIRECIONADORA",
    "placa": "PLACA",
    "prioridade": "PRIORIDADE",
    "desc": "DEFEITO",
    "qtd": "QTD",
    "icd": "ICD",
    "icdf": "ICD_FORMAL",
    "potdeslig": "POT_DESLIGAMENTO",
    "recurso": "RECURSO",
    "tipo": "TIPO_DEFEITO",
    "hh": "HH_ASSOC",
    "prazo": "PRAZO",
    "status": "STATUS",
    "sclick": "STATUS_CLICK",
    "vclick": "VALID_EXEC_CLICK",
    "contabpm": "CONTABILIZA_PM",
    "empresa": "EMPRESA",
    "plano": "NOME_PLANO",
    "turma": "TURMA_EXECUTORA",
    "ucs": "UCS",
    "classeucs": "CLASE_UCS",
    "recreal": "RECURSO_REAL",
    "planoqual": "PLANO_QUALIDADE",
    "escala": "ESCALA",
}
FIELDS = list(COLS) + ["prog", "exec", "obs"]
DATES = {"prazo"}


def clean(v):
    if v is None or v is pd.NaT:
        return ""
    if isinstance(v, float) and pd.isna(v):
        return ""
    if isinstance(v, (pd.Timestamp, dt.datetime, dt.date)):
        return v.strftime("%Y-%m-%d")
    s = str(v).strip()
    if s in ("\\N", "nan", "NaT", "None") or s.startswith("="):
        return ""
    s = " ".join(s.split())
    if s.endswith(".0") and s[:-2].isdigit():
        s = s[:-2]
    return s


def date(v):
    s = clean(v)
    return s[:10] if len(s) >= 10 and s[4] == "-" else ""


df = pd.read_excel(SRC, sheet_name=SHEET)
missing = [c for c in COLS.values() if c not in df.columns]
if missing:
    sys.exit(f"Colunas ausentes na aba {SHEET}: {missing}")

rows, ajustes = [], 0
for r in df.to_dict("records"):
    row = {f: (date(r[c]) if f in DATES else clean(r[c])) for f, c in COLS.items()}
    row["status"] = row["status"] or "PENDENTE"
    d = date(r["DATA_EXEC"])
    ajustada = TESTE_PEND_DATA and d and row["status"] == "PENDENTE"
    if ajustada:
        row["status"] = "EXECUTADO"
        ajustes += 1
    row["prog"] = d
    row["exec"] = d if row["status"] == "EXECUTADO" else ""
    row["obs"] = "TESTE: status PENDENTE alterado para EXECUTADO (linha já tinha DATA_EXEC)" if ajustada else ""
    rows.append(row)

# Codificação compacta: cada coluna vira lista de índices num dicionário de strings
dictionary, index = [], {}
cols = {f: [] for f in FIELDS}
for row in rows:
    for f in FIELDS:
        v = row[f]
        if v not in index:
            index[v] = len(dictionary)
            dictionary.append(v)
        cols[f].append(index[v])

payload = {"geradoEm": dt.datetime.now().isoformat(timespec="seconds"), "fonte": SRC.name, "aba": SHEET,
           "teste": f"{ajustes} pendentes com DATA_EXEC marcadas como executadas" if TESTE_PEND_DATA else "",
           "total": len(rows), "campos": FIELDS, "dic": dictionary, "cols": cols}
OUT.write_text("window.OS_DATA=" + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n",
               encoding="utf-8")
if TESTE_PEND_DATA:
    print(f"TESTE: {ajustes} linhas PENDENTE com DATA_EXEC -> EXECUTADO")
print(f"{len(rows)} ordens ({SHEET}) -> {OUT} ({OUT.stat().st_size / 1e6:.2f} MB, {len(dictionary)} strings)")
