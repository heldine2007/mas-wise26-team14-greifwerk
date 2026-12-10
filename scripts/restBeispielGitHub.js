var URL = Java.type("java.net.URL");
var BufferedReader = Java.type("java.io.BufferedReader");
var InputStreamReader = Java.type("java.io.InputStreamReader");
var StandardCharsets = Java.type("java.nio.charset.StandardCharsets");

var repoOwner = execution.getVariable("repoOwner") || "camunda";
var host = "api" + "." + "github" + "." + "com";
var pfad = "/users/" + encodeURIComponent(repoOwner.trim());
var url = new URL("https://" + host + pfad);

var conn = url.openConnection();
conn.setRequestMethod("GET");
conn.setRequestProperty("Accept", "application/vnd.github+json");
conn.setRequestProperty("User-Agent", "Camunda-Run-Team14-Test");

var statusCode = conn.getResponseCode();
var reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8));
var line, responseBody = "";
while ((line = reader.readLine()) !== null) {
  responseBody += line;
}
reader.close();

var jsonBody = JSON.parse(responseBody);
execution.setVariable("restStatusCode", statusCode);
execution.setVariable("githubName", jsonBody.name || jsonBody.login || "Unbekannt");
execution.setVariable("publicReposCount", jsonBody.public_repos || 0);