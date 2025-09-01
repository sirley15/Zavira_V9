import Institucion from '../models/institucion.js'
import Usuario from '../models/usuario.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

const SECRET = process.env.jwt_secret || 'secret123'

export default class RegistroService {
  
  //        INSTITUCIONES

  // Crear registro + TOKEN
  async registrarInstitucion(datos: any) {
    const {
      nombre_institucion,
      codigo_dane,
      direccion,
      telefono,
      jornada,
      correo,
      password,
    } = datos

    // Hash de contraseña
    const hashedPassword = await bcrypt.hash(String(password), 10)

    const institucion = await Institucion.create({
      nombre_institucion,
      codigo_dane,
      direccion,
      telefono,
      jornada,
      correo,
      password: hashedPassword,
    })

    // Generar token al registrar
    const token = jwt.sign(
      {
        id: institucion.id_institucion,
        correo: institucion.correo,
        rol: 'Administrador',
        timestamp: Date.now(),
      },
      SECRET,
      { expiresIn: '24h' }
    )

    return {
      mensaje: 'Institución registrada correctamente',
      institucion,
      token,
    }
  }

  // Login + TOKEN
  async loginInstitucion(numero_documento: string, password: string) {
    if (!numero_documento || !password) return 'Numero de documento o Contraseña son obligatorio'

    const respuesta = await Institucion.findBy('numero_documento', numero_documento)
    if (!respuesta) return 'El Correo no existe'

    const passwordValida = await bcrypt.compare(String(password), respuesta.password)
    if (!passwordValida) return 'La contraseña es incorrecta'

    const token = jwt.sign(
      {
        id: respuesta.id_institucion,
        correo: respuesta.correo,
        rol: 'Administrador',
        timestamp: Date.now(),
      },
      SECRET,
      { expiresIn: '24h' }
    )

    return {
      mensaje: 'Login exitoso',
      token,
      nombre_institucion: respuesta.nombre_institucion,
      rol: 'Administrador',
    }
  }

  // Cambiar contraseña
  async cambiarPasswordInstitucion(correo: string, nuevaPassword: string) {
    const institucion = await Institucion.findBy('correo', correo)
    if (!institucion) return { error: 'Institución no encontrada' }

    institucion.password = await bcrypt.hash(String(nuevaPassword), 10)
    await institucion.save()
    return { mensaje: 'Contraseña actualizada correctamente' }
  }

  // Perfil (verifica token)
  async perfilInstitucion(token: string) {
    try {
      const jwtcode = jwt.verify(token, SECRET)
      return { mensaje: 'JWT válido', datos: jwtcode }
    } catch (e) {
      return { error: 'Token INVÁLIDO' }
    }
  }

  
  //         ESTUDIANTES
 

  // Crear registro + TOKEN
  async registrarEstudiante(data: any) {
    const {
      nombre_usuario,
      apellido,
      tipo_documento,
      numero_documento,
      grado,
      curso,
      jornada,
      correo,
      id_institucion,
    } = data

    // Password temporal plana y hash
    const ap = String(apellido || '')
    const passwordPlana = String(numero_documento) + ap.slice(-3)
    const passwordEncriptada = await bcrypt.hash(passwordPlana, 10)

    const estudiante = await Usuario.create({
      nombre_usuario,
      apellido,
      tipo_documento,
      numero_documento,
      grado,
      curso,
      jornada,
      correo,
      password: passwordEncriptada,
      rol: 'Usuario',
      id_institucion: id_institucion,
    })

    // Generar token al registrar
    const token = jwt.sign(
      {
        id: estudiante.id_usuario,
        documento: estudiante.numero_documento,
        rol: estudiante.rol,
        timestamp: Date.now(),
      },
      SECRET,
      { expiresIn: '24h' }
    )

    return {
      mensaje: 'Estudiante registrado correctamente',
      password_temporal: passwordPlana,
      estudiante,
      token,
    }
  }

  // Login + TOKEN
  async loginEstudiante(numero_documento: string, password: string) {
    if (!numero_documento || !password)
      return 'Numero de documento o Contraseña son obligatorio'

    const estudiante = await Usuario.findBy('numero_documento', numero_documento)
    if (!estudiante) return 'El usuario no existe'

    const passwordValida = await bcrypt.compare(String(password), estudiante.password)
    if (!passwordValida) return 'Contraseña incorrecta'

    const token = jwt.sign(
      {
        id: estudiante.id_usuario,
        documento: estudiante.numero_documento,
        rol: estudiante.rol,
        timestamp: Date.now(),
      },
      SECRET,
      { expiresIn: '24h' }
    )

    return {
      mensaje: 'Login exitoso',
      token,
      nombre_usuario: estudiante.nombre_usuario,
      rol: estudiante.rol,
    }
  }

  // Cambiar contraseña
  async cambiarPasswordEstudiante(correo: string, nuevaPassword: string) {
    const estudiante = await Usuario.query()
      .where('correo', correo)
      .where('rol', 'Usuario')
      .first()

    if (!estudiante) return { error: 'Usuario no encontrado' }

    estudiante.password = await bcrypt.hash(String(nuevaPassword), 10)
    await estudiante.save()

    return { mensaje: 'Contraseña actualizada correctamente' }
  }

  // Perfil (verifica token)
  async perfilEstudiante(token: string) {
    try {
      const jwtcode = jwt.verify(token, SECRET)
      return { mensaje: 'JWT válido', datos: jwtcode }
    } catch (e) {
      return { error: 'Token INVÁLIDO' }
    }
  }

}
  