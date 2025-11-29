#version 300 es
precision mediump float;

out vec4 FragColor;

uniform float ambientStrength; 
uniform float specularStrength;
uniform float diffuseStrength;
uniform float shininess;
uniform float normalMapStrength; // 法线贴图强度控制

in vec3 FragPos;        // 相机观察的片元位置
in vec2 TexCoord;       // 纹理坐标
in vec4 FragPosLightSpace; // 光源观察的片元位置
in mat3 TBN;            // 切线-副切线-法线矩阵

uniform vec3 viewPos;           // 相机位置
uniform vec4 u_lightPosition;   // 光源位置	
uniform vec3 lightColor;        // 入射光颜色

uniform sampler2D diffuseTexture;
uniform sampler2D normalTexture;  // 法线贴图
uniform sampler2D depthTexture;
uniform samplerCube cubeSampler;// 盒子纹理采样器

float shadowCalculation(vec4 fragPosLightSpace, vec3 normal, vec3 lightDir)
{
    float shadow = 0.0;  // 默认为非阴影
    
    // 将片元位置从裁剪空间转换到标准设备坐标 [0,1]
    vec3 projCoords = fragPosLightSpace.xyz / fragPosLightSpace.w;
    projCoords = projCoords * 0.5 + 0.5;  // 从[-1,1]映射到[0,1]
    
    // 检查片元是否在光照视锥体内
    if(projCoords.z > 1.0) {
        return 0.0;  // 在视锥体外部，不计算阴影
    }
    
    // 从深度纹理中获取存储的深度值
    float closestDepth = texture(depthTexture, projCoords.xy).r;
    
    // 获取当前片元在光源空间中的深度
    float currentDepth = projCoords.z;
    
    // 添加偏移以减少阴影痤疮问题
    float bias = max(0.05 * (1.0 - dot(normal, lightDir)), 0.005);
    
    // 简化的PCF阴影采样，避免类型错误
    float texelSize = 0.001; // 使用固定的采样步长
    
    for(int x = -1; x <= 1; x++) {
        for(int y = -1; y <= 1; y++) {
            // 计算采样偏移
            vec2 offset = vec2(float(x) * texelSize, float(y) * texelSize);
            float pcfDepth = texture(depthTexture, projCoords.xy + offset).r;
            if(currentDepth - bias > pcfDepth) {
                shadow += 1.0;
            }
        }
    }
    shadow = shadow / 9.0;  // 平均9个采样点
    
    return shadow;
}        

void main()
{
    // 采样纹理颜色
    vec3 TextureColor = texture(diffuseTexture, TexCoord).rgb;

    // 从法线贴图中获取法线信息（切线空间）
    vec3 normalMapNormal = texture(normalTexture, TexCoord).rgb;
    // 将法线贴图值从[0,1]范围转换到[-1,1]范围
    normalMapNormal = normalize(normalMapNormal * 2.0 - 1.0);
    
    // 使用法线贴图强度参数控制凹凸效果
    // 混合原始法线方向和法线贴图方向
    // 在这个简化实现中，我们直接使用法线贴图的法线，但乘以强度因子
    normalMapNormal = normalize(vec3(
        normalMapNormal.x * normalMapStrength,
        normalMapNormal.y * normalMapStrength,
        normalMapNormal.z + (1.0 - normalMapStrength)
    ));
    
    // 使用TBN矩阵将切线空间法线转换到世界空间
    vec3 norm = normalize(TBN * normalMapNormal);
    vec3 lightDir;
    
    // 根据光源类型计算光照方向
    if(u_lightPosition.w > 0.99) { // 点光源
        lightDir = normalize(u_lightPosition.xyz - FragPos);
    } else { // 方向光源
        lightDir = normalize(u_lightPosition.xyz);
    }
    
    vec3 viewDir = normalize(viewPos - FragPos);
    vec3 halfDir = normalize(viewDir + lightDir);

    // Phong着色模型计算
    // 环境光
    vec3 ambient = ambientStrength * lightColor;
    
    // 漫反射
    float diff = max(dot(norm, lightDir), 0.0);
    vec3 diffuse = diffuseStrength * diff * lightColor;
    
    // 镜面反射
    float spec = pow(max(dot(norm, halfDir), 0.0), shininess);
    vec3 specular = specularStrength * spec * lightColor;
  
    vec3 lightReflectColor = ambient + diffuse + specular;

    // 计算阴影
    float shadow = shadowCalculation(FragPosLightSpace, norm, lightDir);
    
    // 混合阴影和光照
    vec3 resultColor = (1.0 - shadow * 0.5) * lightReflectColor * TextureColor;
    
    FragColor = vec4(resultColor, 1.0);
}


