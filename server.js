import { pool } from "./db/pool.js";
import { realizarTransaccion } from "./transaccion/transaccion.js";
import chalk from "chalk";

async function main() {
    // Limpiar tablas para realizar pruebas
    await pool.query("TRUNCATE TABLE clientes, productos, pedidos, detalles_pedido RESTART IDENTITY CASCADE");
    console.log( chalk.bgBlue('*** Se han limpiado las tablas antes de iniciar las pruebas ***'));

    // Preparacion: Insertar productos para las pruebas
    const resultados = await pool.query("INSERT INTO productos (nombre, precio, stock) VALUES ('Laptop Prueba', 1200.00, 10), ('Mouse Prueba', 25.00, 50) RETURNING producto_id");

    const id_producto1 = resultados.rows[0].producto_id;
    const id_producto2 = resultados.rows[1].producto_id;

    console.log(chalk.bgBlue(`*** Productos de prueba insertados (ID ${id_producto1}: Laptop, ID ${id_producto2}: Mouse). ***`));
 
    // --- CASO 1: Transacción exitosa (Debe hacer COMMIT) ---
    console.log(chalk.green('\nINICIO DE PRUEBA 1: Transacción Exitosa (COMMIT)'));

    const detallesExito = [
        { producto_id: id_producto1, cantidad: 1 }, // Laptop
        { producto_id: id_producto2, cantidad: 2 }  // Mouse
    ];
    
    const resultadoExito = await realizarTransaccion('20.123.456-7', 'Homero Simpson', detallesExito);

    console.log(chalk.bgBlue('\nRESULTADO FINAL PRUEBA 1:', resultadoExito.message));
  
    // --- CASO 2: Transacción con error Producto Desconocido (Debe hacer ROLLBACK) ---
    console.log(chalk.redBright('\nINICIO DE PRUEBA 2: Transacción con Error Producto Desconocido (ROLLBACK)'));

    const detallesErrorID = [
        { producto_id: id_producto1, cantidad: 1 },      // Se actualiza stock de Laptop
        { producto_id: 9999, cantidad: 10 }   // Simular Error producto No existente
    ];

    // Usar un RUT diferente para evitar la restricción UNIQUE de la tabla clientes.
    const resultadoErrorID = await realizarTransaccion('22.987.654-3', 'Marge Simpson', detallesErrorID);
    console.log(chalk.bgBlue('\nRESULTADO FINAL PRUEBA 2:', resultadoErrorID.message));

    // --- CASO 3: Transacción con error Stock Insuficiente (Debe hacer ROLLBACK) ---
    console.log(chalk.redBright('\nINICIO DE PRUEBA 3: Transacción con Error Stock Insuficiente (ROLLBACK)'));

    const detallesErrorStock = [
        { producto_id: id_producto1, cantidad: 1 },      // Se actualiza stock de Laptop
        { producto_id: id_producto2, cantidad: 2000 }   // Simular Error no hay stock suficiente
    ];

    // Usar un RUT diferente para evitar la restricción UNIQUE de la tabla clientes.
    const resultadoErrorStock = await realizarTransaccion('17.999.694-3', 'Montgomery Burns', detallesErrorStock);
    console.log(chalk.bgBlue('\nRESULTADO FINAL PRUEBA 3:', resultadoErrorStock.message));
    
    // --- CASO 4: Repetir transacción 1, error Usuario ya Existente (Debe hacer ROLLBACK) ---
    console.log(chalk.redBright('\nINICIO DE PRUEBA 4: Transacción con usuario ya existente (ROLLBACK)'));
    const resultadoErrorUsuario = await realizarTransaccion('20.123.456-7', 'Homero Simpson', detallesExito);
    console.log(chalk.bgBlue('\nRESULTADO FINAL PRUEBA 4:', resultadoErrorUsuario.message));
    
    // Cerrar el pool de forma segura al finalizar todas las operaciones
    await pool.end();
    console.log(chalk.greenBright('\nPrograma finalizado y pool de conexiones cerrado.'));
}

main();