import { Text, View, StyleSheet, TextInput } from "react-native";

export default function Index() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Kookmaatje</Text>
      </View>
      <View>
        <TextInput style={styles.searchBar} placeholder="Zoek">
        </TextInput>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
  },
  header: {
    height: 100,
    width: "auto",
    backgroundColor: "green",
    display: "flex",
    justifyContent: "flex-end"
  },
  title: {
    fontFamily: "Roboto",
    fontSize: 20,
    color: "white",
    padding: 10
  },
  searchBar: {
    margin: 10,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10
  },
});
