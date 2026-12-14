# 0.0.1565 — nota de infra do preview (sem mudança funcional)

Última tentativa de rebuild do preview a partir do estado atual do repositório
(0.0.1564 / 982ee38, tudo commitado): nenhum arquivo de produto alterado, nenhuma
migration, nenhum toque na Loja (erro autorizado mantido). Este arquivo existe
apenas para viabilizar o ciclo QA → commit → rebuild sem bump de APP_VERSION.

Se o preview continuar abortando por timeout do pods-manager, NÃO criar novas
versões — apenas reportar a falha com o motivo exato retornado.
