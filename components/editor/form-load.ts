import { createContext } from "react";

/**
 * Quantas vezes o formulário foi trocado pelo que está salvo ("Usar o que foi salvo" e
 * "Carregar a versão salva"). O que só valia para o conteúdo anterior compara com este número.
 */
export const FormLoadContext = createContext(0);
