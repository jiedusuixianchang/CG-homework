#version 300 es

//uniform所用顶点公用的数据 ,IN variable
uniform mat4 u_ModelMatrix;
uniform mat4 u_ViewMatrix;
uniform mat4 u_ProjectionMatrix;
uniform mat4 u_LightSpaceMatrix;

//in每顶点各用的属性，IN variable
in vec4 vPosition;   //顶点位置         
in vec4 vNormal;     //为作光照计算，从JS传递过来的顶点属性参数：顶点法向量			 
in vec2 vTexCoord;
in vec4 vTangent;    //切线向量，用于构建TBN矩阵

out vec2 TexCoord;
out vec3 FragPos;
out vec3 Normal;
out vec4 FragPosLightSpace;
out mat3 TBN;        //切线-副切线-法线矩阵，用于将法线贴图中的法线转换到世界空间

void main() { 
    gl_Position=u_ProjectionMatrix*u_ViewMatrix*u_ModelMatrix*vPosition;

    FragPos = (u_ModelMatrix * vPosition).xyz;
    Normal = transpose(inverse(mat3(u_ModelMatrix))) * vNormal.xyz;
    
    // 计算切线和副切线，构建TBN矩阵
    vec3 T = normalize(transpose(inverse(mat3(u_ModelMatrix))) * vTangent.xyz);
    vec3 N = normalize(Normal);
    // 确保切线与法线正交
    T = normalize(T - dot(T, N) * N);
    // 计算副切线
    vec3 B = cross(N, T);
    
    // 构建TBN矩阵（注意：在片段着色器中可能需要转置，取决于变换方向）
    TBN = mat3(T, B, N);
    
    TexCoord = vTexCoord;

    FragPosLightSpace = u_LightSpaceMatrix * vec4(FragPos, 1.0);
}
