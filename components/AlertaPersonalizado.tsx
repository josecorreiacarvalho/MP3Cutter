
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export type TipoAlerta =
  | "info"
  | "sucesso"
  | "erro"
  | "atencao"
  | "excluir";

type BotaoAlerta = {
  texto: string;
  estilo?: "normal" | "cancelar" | "destrutivo";
  onPress?: () => void | Promise<void>;
};

export type DadosAlerta = {
  titulo: string;
  mensagem: string;
  tipo?: TipoAlerta;
  botoes?: BotaoAlerta[];
};

type Props = {
  alerta: DadosAlerta | null;
  onFechar: () => void;
};

const configuracoes = {
  info: {
    icone: "information-circle-outline",
    cor: "#38BDF8",
  },
  sucesso: {
    icone: "checkmark-circle-outline",
    cor: "#4ADE80",
  },
  erro: {
    icone: "close-circle-outline",
    cor: "#F87171",
  },
  atencao: {
    icone: "warning-outline",
    cor: "#FBBF24",
  },
  excluir: {
    icone: "trash-outline",
    cor: "#F87171",
  },
} as const;

export default function AlertaPersonalizado({
  alerta,
  onFechar,
}: Props) {
  if (!alerta) return null;

  const tipo = alerta.tipo ?? "info";
  const configuracao = configuracoes[tipo];

  const botoes: BotaoAlerta[] = alerta.botoes?.length
    ? alerta.botoes
    : [{ texto: "OK" }];

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onFechar}
    >
      <View style={styles.fundo}>
        <View
          style={styles.card}
          accessibilityViewIsModal
        >
          <View
            style={[
              styles.areaIcone,
              {
                backgroundColor: configuracao.cor + "18",
                borderColor: configuracao.cor + "55",
              },
            ]}
          >
            <Ionicons
              name={configuracao.icone}
              size={36}
              color={configuracao.cor}
            />
          </View>

          <Text style={styles.titulo}>
            {alerta.titulo}
          </Text>

          <Text style={styles.mensagem}>
            {alerta.mensagem}
          </Text>

          <View
            style={[
              styles.botoes,
              botoes.length > 2 && styles.botoesVerticais,
            ]}
          >
            {botoes.map((botao, index) => (
              <Pressable
                key={index}
                accessibilityRole="button"
                onPress={async () => {
                  onFechar();
                  await botao.onPress?.();
                }}
                style={({ pressed }) => [
                  styles.botao,

                  botoes.length <= 2 && {
                    flex: 1,
                  },

                  botao.estilo === "cancelar" &&
                    styles.botaoCancelar,

                  botao.estilo === "destrutivo" &&
                    styles.botaoExcluir,

                  pressed && styles.pressionado,
                ]}
              >
                <Text style={styles.textoBotao}>
                  {botao.texto}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    backgroundColor: "rgba(7, 17, 31, 0.35)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 25,
  },

  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "rgba(25, 48, 68, 0.88)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(125, 211, 252, 0.45)",
    padding: 22,
    alignItems: "center",
    gap: 14,
  },

  areaIcone: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  titulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 19,
    color: "#FFFFFF",
    textAlign: "center",
  },

  mensagem: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    lineHeight: 21,
    color: "#E2E8F0",
    textAlign: "center",
  },

  botoes: {
    flexDirection: "row",
    width: "100%",
    gap: 10,
    marginTop: 8,
  },

  botoesVerticais: {
    flexDirection: "column",
  },

  botao: {
    minHeight: 46,
    backgroundColor: "rgba(3, 105, 161, 0.85)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.45)",
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 12,
  },

  botaoCancelar: {
    backgroundColor: "rgba(71, 85, 105, 0.65)",
    borderColor: "rgba(148, 163, 184, 0.35)",
  },

  botaoExcluir: {
    backgroundColor: "rgba(185, 28, 28, 0.85)",
    borderColor: "rgba(248, 113, 113, 0.45)",
  },

  textoBotao: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: "#FFFFFF",
    textAlign: "center",
  },

  pressionado: {
    opacity: 0.65,
  },
});
