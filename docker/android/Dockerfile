# Image with everything needed to build the Android APK, so nothing Android-related
# is installed on the host. Used by scripts/build-apk.sh.
FROM eclipse-temurin:21-jdk-noble

ENV ANDROID_HOME=/opt/android-sdk \
    ANDROID_SDK_ROOT=/opt/android-sdk \
    NODE_MAJOR=24
ENV PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools

RUN apt-get update \
 && apt-get install -y --no-install-recommends curl unzip git rsync ca-certificates gnupg \
 && curl -fsSL https://deb.nodesource.com/setup_${NODE_MAJOR}.x | bash - \
 && apt-get install -y --no-install-recommends nodejs \
 && rm -rf /var/lib/apt/lists/*

# Command-line tools 19 still ship the classic sdkmanager.
RUN mkdir -p $ANDROID_HOME/cmdline-tools \
 && curl -fsSLo /tmp/tools.zip https://dl.google.com/android/repository/commandlinetools-linux-13114758_latest.zip \
 && unzip -q /tmp/tools.zip -d /tmp/tools \
 && mv /tmp/tools/cmdline-tools $ANDROID_HOME/cmdline-tools/latest \
 && rm -rf /tmp/tools /tmp/tools.zip

# Versions required by React Native 0.88 (node_modules/react-native/gradle/libs.versions.toml).
RUN yes | sdkmanager --licenses > /dev/null \
 && sdkmanager --install \
      "platform-tools" \
      "platforms;android-37.0" \
      "build-tools;37.0.0" \
      "ndk;27.1.12297006" \
      "cmake;3.22.1" > /dev/null \
 && chmod -R a+rwX $ANDROID_HOME

COPY build-inside.sh /usr/local/bin/build-inside.sh
# The build runs as the host user (so ./out is not owned by root); /cache is a named
# volume that inherits these permissions the first time it is created.
RUN chmod +x /usr/local/bin/build-inside.sh \
 && mkdir -p /work /cache \
 && chmod 777 /work /cache

WORKDIR /work
ENTRYPOINT ["/usr/local/bin/build-inside.sh"]
