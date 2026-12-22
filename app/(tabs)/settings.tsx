import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useTema, type CoresTema, type Tema } from "../../tema";

import { obterPasta, escolherPasta, nomePasta } from "../../armazenamento";
import AlertaPersonalizado, {
  type DadosAlerta,
} from "../../components/AlertaPersonalizado";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { tema, cores, imagemFundo, alterarTema } = useTema();
  const styles = useMemo(() => criarEstilos(cores), [cores]);
  const salvandoTema = useRef(false);
  const [mudandoTema, setMudandoTema] = useState(false);
  const [pasta, setPasta] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [alerta, setAlerta] = useState<DadosAlerta | null>(null);

  useEffect(() => {
    obterPasta()
      .then(setPasta)
      .catch(() => {
        setAlerta({
          titulo: "Atenção",
          mensagem: "Não foi possível carregar a pasta.",
          tipo: "atencao",
        });
      });
  }, []);

  async function escolherTema(novo: Tema) {
    if (salvandoTema.current || novo === tema) return;
    salvandoTema.current = true;
    setMudandoTema(true);
    try {
      await alterarTema(novo);
    } catch {
      setAlerta({
        titulo: "Atenção",
        mensagem: "Não foi possível salvar o tema escolhido.",
        tipo: "erro",
      });
    } finally {
      salvandoTema.current = false;
      setMudandoTema(false);
    }
  }

  async function configurarPasta(criar: boolean) {
    if (ocupado) return;

    setOcupado(true);

    try {
      const resultado = await escolherPasta(criar);

      if (resultado) {
        setPasta(resultado);

        setAlerta({
          titulo: "Pasta configurada",
          mensagem: "Os recortes serão salvos nesta pasta.",
          tipo: "sucesso",
        });
      }
    } catch (erro) {
      setAlerta({
        titulo: "Atenção",
        mensagem: "Não foi possível configurar a pasta.\n" + String(erro),
        tipo: "erro",
      });
    } finally {
      setOcupado(false);
    }
  }

  return (
    <ImageBackground
      source={imagemFundo}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.tituloContainer}>
          <View style={styles.areaTitulo}>
            <Text style={styles.titulo}>Ajustes</Text>
          </View>
        </View>

        <ScrollView
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.conteudo,
            { paddingBottom: insets.bottom + 78 },
          ]}
        >
          <View style={styles.card}>
            <View style={styles.cabecalho}>
              <Ionicons
                name="color-palette-outline"
                size={26}
                color={cores.destaque}
              />
              <Text style={styles.subtitulo}>Aparência</Text>
            </View>
            <View style={styles.temas}>
              {(["claro", "escuro"] as const).map((item) => {
                const ativo = tema === item;
                return (
                  <Pressable
                    key={item}
                    accessibilityRole="radio"
                    accessibilityState={{
                      checked: ativo,
                      disabled: mudandoTema,
                    }}
                    disabled={mudandoTema}
                    onPress={() => void escolherTema(item)}
                    style={[styles.temaOpcao, ativo && styles.temaAtivo]}
                  >
                    <Ionicons
                      name={item === "claro" ? "sunny-outline" : "moon-outline"}
                      size={21}
                      color={ativo ? cores.sobreBotao : cores.destaque}
                    />
                    <Text
                      style={[
                        styles.textoTema,
                        ativo && { color: cores.sobreBotao },
                      ]}
                    >
                      {item === "claro" ? "Claro" : "Escuro"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Pasta de armazenamento */}
          <View style={styles.card}>
            <View style={styles.cabecalho}>
              <Ionicons
                name="folder-open-outline"
                size={26}
                color={cores.destaque}
              />

              <Text style={styles.subtitulo}>Pasta de armazenamento</Text>
            </View>

            <Text style={styles.descricao}>
              Local onde serão salvos os áudios recortados.
            </Text>

            <View style={styles.pastaCard}>
              <Ionicons name="folder" size={32} color={cores.destaque} />

              <View style={styles.dados}>
                <Text style={styles.nome}>
                  {pasta ? nomePasta(pasta) : "Nenhuma pasta configurada"}
                </Text>

                <Text style={styles.descricao}>
                  {pasta
                    ? "Pasta de destino"
                    : "Escolha onde salvar seus áudios"}
                </Text>
              </View>
            </View>

            <Pressable
              style={styles.botao}
              disabled={ocupado}
              onPress={() => configurarPasta(true)}
            >
              <Ionicons
                name="folder-open-outline"
                size={21}
                color={cores.sobreBotao}
              />

              <Text style={styles.textoBotao}>Criar pasta MP3Cutter</Text>
            </Pressable>

            <Pressable
              style={styles.botaoSecundario}
              disabled={ocupado}
              onPress={() => configurarPasta(false)}
            >
              <Ionicons
                name="swap-horizontal-outline"
                size={21}
                color={cores.destaque}
              />

              <Text style={styles.textoSecundario}>
                {pasta ? "Alterar pasta" : "Escolher pasta"}
              </Text>
            </Pressable>

            {pasta && (
              <View style={styles.status}>
                <Ionicons
                  name="checkmark-circle"
                  size={19}
                  color={cores.sucesso}
                />

                <Text style={styles.descricao}>
                  Salvamento automático configurado
                </Text>
              </View>
            )}
          </View>

          {/* Sobre o aplicativo */}
          <View style={styles.card}>
            <View style={styles.cabecalho}>
              <Ionicons
                name="information-circle-outline"
                size={26}
                color={cores.destaque}
              />

              <Text style={styles.subtitulo}>Sobre o aplicativo</Text>
            </View>

            <Text style={styles.nome}>MP3 Cutter</Text>

            <Text style={styles.descricao}>Seu editor de áudio.</Text>

            <Text style={styles.versao}>Versão 2.0</Text>
          </View>

          {/* Desenvolvimento */}
          <View style={[styles.card, { paddingVertical: 7 }]}>
            <View style={styles.desenvolvedor}>
              <View style={styles.dados}>
                <Text style={styles.descricao}>Desenvolvido por</Text>

                <Text style={styles.nome}>José Correia Carvalho</Text>

                <Text style={styles.descricao}>Desenvolvedor</Text>

                <Image
                  source={require("../../assets/images/rubrica-dark.png")}
                  style={styles.rubrica}
                  resizeMode="contain"
                />
              </View>

              <Image
                source={require("../../assets/images/foto-jose.png")}
                style={styles.foto}
                resizeMode="cover"
              />
            </View>
          </View>
        </ScrollView>

        <AlertaPersonalizado alerta={alerta} onFechar={() => setAlerta(null)} />
      </SafeAreaView>
    </ImageBackground>
  );
}

const criarEstilos = (cores: CoresTema) =>
  StyleSheet.create({
    temas: {
      flexDirection: "row",
      gap: 8,
      marginTop: 4,
    },

    temaOpcao: {
      flex: 1,
      minHeight: 42,
      borderRadius: 12,
      backgroundColor: cores.campo,
      borderWidth: 1,
      borderColor: cores.borda,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: 8,
    },

    temaAtivo: {
      backgroundColor: cores.botao,
      borderColor: cores.botao,
    },

    textoTema: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 14,
      color: cores.texto,
    },

    background: {
      flex: 1,
      backgroundColor: cores.fundo,
    },

    container: {
      flex: 1,
      paddingHorizontal: 12,
      backgroundColor: "transparent",
    },

    tituloContainer: {
      alignItems: "center",
      paddingTop: 8,
      paddingBottom: 7,
    },

    botaoVoltar: {
      position: "absolute",
      top: 9,
      left: 0,
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: cores.iconeFundo,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1,
    },

    areaTitulo: {
      width: "70%",
      height: 44,
      justifyContent: "center",
      alignItems: "center",
    },

    titulo: {
      fontFamily: "Poppins_700Bold",
      fontSize: 24,
      color: cores.texto,
      textAlign: "center",
    },

    conteudo: {
      gap: 10,
      paddingBottom: 5,
    },

    card: {
      backgroundColor: cores.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: cores.borda,
      padding: 11,
      gap: 5,
    },

    cabecalho: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 2,
    },

    subtitulo: {
      flexShrink: 1,
      fontFamily: "Poppins_600SemiBold",
      fontSize: 17,
      color: cores.texto,
    },

    nome: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 16,
      color: cores.texto,
    },

    descricao: {
      fontFamily: "Poppins_400Regular",
      fontSize: 13,
      color: cores.textoSecundario,
    },

    versao: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      color: cores.destaque,
    },

    pastaCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 5,
      paddingHorizontal: 10,
      marginVertical: 2,
      borderRadius: 13,
      backgroundColor: cores.campo,
      borderWidth: 1,
      borderColor: cores.borda,
    },

    botao: {
      backgroundColor: cores.botao,
      borderRadius: 13,
      paddingVertical: 5,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },

    textoBotao: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 13,
      color: cores.sobreBotao,
    },

    botaoSecundario: {
      borderRadius: 13,
      borderWidth: 1,
      borderColor: cores.borda,
      paddingVertical: 3,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },

    textoSecundario: {
      fontFamily: "Poppins_500Medium",
      fontSize: 13,
      color: cores.destaque,
    },

    status: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      marginTop: 5,
    },

    desenvolvedor: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },

    dados: {
      flex: 1,
      gap: 3,
    },

    foto: {
      width: 90,
      height: 120,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: cores.destaque,
    },

    rubrica: {
      width: 150,
      maxWidth: "100%",
      height: 55,
      marginTop: 5,
      tintColor: cores.texto,
    },
  });
