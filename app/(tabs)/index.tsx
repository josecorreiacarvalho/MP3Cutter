import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useMemo, useRef } from "react";
import {
  Alert,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { selecionarArquivo } from "../../modules/audio-engine/seletor";
import { useTema, type CoresTema } from "@/tema";

const atalhos = [
  {
    titulo: "Meus recortes",
    descricao: "Acesse seus áudios salvos.",
    icone: "folder-open-outline",
    rota: "/recortes",
  },
  {
    titulo: "Converter áudio",
    descricao: "Transforme vídeos em MP3.",
    icone: "swap-horizontal-outline",
    rota: "/converter",
  },
  {
    titulo: "Unir áudios",
    descricao: "Junte músicas em um único arquivo.",
    icone: "git-merge-outline",
    rota: "/unir",
  },
] as const;

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { cores, imagemFundo, tema } = useTema();
  const styles = useMemo(
    () => criarEstilos(cores, tema === "claro"),
    [cores, tema],
  );
  const selecionando = useRef(false);

  async function abrirAudio() {
    if (selecionando.current) return;
    selecionando.current = true;
    try {
      const resultado = await selecionarArquivo({
        type: "audio/*",
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (resultado.canceled) return;
      router.push({
        pathname: "/(tabs)/audios",
        params: {
          arquivo: JSON.stringify(resultado.assets[0]),
          selecao: String(Date.now()),
        },
      });
    } catch (error) {
      Alert.alert(
        "Erro ao selecionar áudio",
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      selecionando.current = false;
    }
  }

  return (
    <ImageBackground
      source={imagemFundo}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView
        style={styles.container}
        edges={["top", "left", "right"]}
      >
        <View style={styles.cabecalho}>
          <View style={styles.marca}>
            <Ionicons
              name="cut-outline"
              size={38}
              color={cores.destaque}
            />
            <Ionicons
              name="pulse"
              size={29}
              color={cores.destaque}
            />
          </View>
          <Text style={styles.titulo}>MP3 Cutter</Text>
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.conteudo,
            { paddingBottom: insets.bottom + 78 },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Selecionar áudio para recortar"
            style={({ pressed }) => [
              styles.cardPrincipal,
              pressed && styles.pressionado,
            ]}
            onPress={abrirAudio}
          >
            <View style={styles.linha}>
              <View style={styles.iconePrincipal}>
                <Ionicons
                  name="cut-outline"
                  size={36}
                  color={cores.destaque}
                />
              </View>
              <View style={styles.informacoes}>
                <Text style={styles.cardTituloPrincipal}>Cortar áudio</Text>
                <Text style={styles.descricao}>Recorte suas músicas e áudios.</Text>
              </View>
            </View>
            <View
              style={styles.onda}
              accessibilityElementsHidden
              importantForAccessibility="no"
            >
              {Array.from({ length: 40 }, (_, i) => (
                <View
                  key={i}
                  style={{
                    width: 3,
                    height:
                      8 + Math.abs(
                        Math.sin(i * 1.65) * Math.cos(i * 0.39),
                      ) * 46,
                    borderRadius: 3,
                    backgroundColor:
                      i > 6 && i < 34
                        ? cores.destaque
                        : cores.ondaExterna,
                  }}
                />
              ))}
            </View>
            <View style={styles.botao}>
              <Ionicons
                name="folder-open-outline"
                size={23}
                color={cores.sobreBotao}
              />
              <Text style={styles.botaoTexto}>Selecionar áudio</Text>
            </View>
          </Pressable>
          {atalhos.map((item) => (
            <Pressable
              key={item.rota}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.card,
                pressed && styles.pressionado,
              ]}
              onPress={() => router.push(item.rota)}
            >
              <View style={styles.icone}>
                <Ionicons
                  name={item.icone}
                  size={29}
                  color={cores.destaque}
                />
              </View>
              <View style={styles.informacoes}>
                <Text style={styles.cardTitulo}>{item.titulo}</Text>
                <Text style={styles.descricao}>{item.descricao}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const criarEstilos = (cores: CoresTema, claro: boolean) => StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: cores.fundo,
  },

  container: {
    flex: 1,
    paddingHorizontal: 12,
  },

  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingTop: 28,
    paddingBottom: 28,
  },

  marca: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 8,
    borderRightWidth: 1,
    borderRightColor: cores.borda,
  },

  titulo: {
    fontFamily: "Poppins_700Bold",
    fontSize: 28,
    color: cores.texto,
    flexShrink: 1,
  },

  conteudo: {
    flexGrow: 1,
    gap: 12,
    paddingHorizontal: 2,
    paddingTop: 3,
    paddingBottom: 8,
  },

  cardPrincipal: {
    flexGrow: 1,
    justifyContent: "center",
    backgroundColor: cores.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: 16,
    gap: 16,
    elevation: claro ? 4 : 0,
    shadowColor: cores.sombra,
  },

  card: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cores.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: 12,
    gap: 12,
    minHeight: 76,
    elevation: claro ? 3 : 0,
    shadowColor: cores.sombra,
  },

  pressionado: {
    opacity: 0.78,
  },

  linha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  iconePrincipal: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRightWidth: 1,
    borderRightColor: cores.borda,
    paddingRight: 8,
  },

  icone: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: cores.iconeFundo,
    alignItems: "center",
    justifyContent: "center",
  },

  informacoes: {
    flex: 1,
  },

  cardTituloPrincipal: {
    fontFamily: "Poppins_700Bold",
    fontSize: 22,
    color: cores.texto,
  },

  cardTitulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 17,
    color: cores.texto,
  },

  descricao: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: cores.textoSecundario,
  },

  onda: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    overflow: "hidden",
    paddingHorizontal: 6,
  },

  botao: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cores.botao,
    borderRadius: 15,
    minHeight: 50,
    gap: 9,
  },

  botaoTexto: {
    fontFamily: "Poppins_700Bold",
    fontSize: 16,
    color: cores.sobreBotao,
  },
});
