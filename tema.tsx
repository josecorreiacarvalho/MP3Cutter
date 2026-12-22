import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Tema = "claro" | "escuro";
const CHAVE_TEMA = "@mp3cutter/tema";

const paletas = {
  claro: {
    fundo: "#E3F2FC",
    texto: "#102A43",
    textoSecundario: "#475D73",
    destaque: "#0069DF",
    botao: "#0064D9",
    sobreBotao: "#FFFFFF",
    card: "rgba(255, 255, 255, 0.95)",
    superficie: "#FFFFFF",
    campo: "#EDF6FC",
    borda: "#D2E5F0",
    iconeFundo: "#DCEFFA",
    ondaExterna: "#7BC9EB",
    barra: "rgba(255, 255, 255, 0.97)",
    abaAtiva: "#DCEFFA",
    sombra: "#54768F",
    sucesso: "#15803D",
    erro: "#C62828",
    overlay: "rgba(15, 23, 42, 0.36)",
  },
  escuro: {
    fundo: "#071526",
    texto: "#F1F7FF",
    textoSecundario: "#A9BDD1",
    destaque: "#38BDF8",
    botao: "#0369A1",
    sobreBotao: "#FFFFFF",
    card: "rgba(19, 37, 57, 0.95)",
    superficie: "#13253B",
    campo: "#0C1E31",
    borda: "#2C4860",
    iconeFundo: "#18394E",
    ondaExterna: "#28617D",
    barra: "rgba(13, 29, 47, 0.97)",
    abaAtiva: "#18394E",
    sombra: "#000000",
    sucesso: "#4ADE80",
    erro: "#F87171",
    overlay: "rgba(0, 0, 0, 0.65)",
  },
};

export type CoresTema = typeof paletas.claro;
const fundos: Record<Tema, number> = {
  claro: require("./assets/images/mp3-fundo-claro.png"),
  escuro: require("./assets/images/mp3-fundo-escuro.png"),
};

type ContextoTema = {
  tema: Tema;
  cores: CoresTema;
  imagemFundo: number;
  alterarTema: (novoTema: Tema) => Promise<void>;
};

const Contexto = createContext<ContextoTema | null>(null);

export function TemaProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>("claro");
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    let ativo = true;
    AsyncStorage.getItem(CHAVE_TEMA)
      .then((salvo) => {
        if (ativo && (salvo === "claro" || salvo === "escuro")) {
          setTema(salvo);
        }
      })
      .catch((erro) => console.warn("Não foi possível carregar o tema", erro))
      .finally(() => {
        if (ativo) setCarregado(true);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const alterarTema = useCallback(async (novoTema: Tema) => {
    await AsyncStorage.setItem(CHAVE_TEMA, novoTema);
    setTema(novoTema);
  }, []);

  const valor = useMemo<ContextoTema>(
    () => ({
      tema,
      cores: paletas[tema],
      imagemFundo: fundos[tema],
      alterarTema,
    }),
    [tema, alterarTema],
  );

  if (!carregado) return null;
  return (
    <Contexto.Provider value={valor}>
      {children}
    </Contexto.Provider>
  );
}

export function useTema() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useTema deve ser usado dentro de TemaProvider.");
  return valor;
}
